// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";
import {Id, IMorpho} from "morpho-blue/src/interfaces/IMorpho.sol";
import {AddMarkets} from "../script/AddMarkets.s.sol";
import {IChainlinkFeed} from "../src/interfaces/IChainlinkFeed.sol";
import {IRiskManager} from "../src/interfaces/IRiskManager.sol";
import {ISessionOracle} from "../src/interfaces/ISessionOracle.sol";
import {Session} from "../src/interfaces/Types.sol";

/// SC-90 on a fork of Monad mainnet: Chainlink xStocks markets added to the live deployment through the
/// timelock, and opening disabled on the Anchored markets (D-121).
contract AddMarketsTest is Test {
    /// 2 December 2026, after the feeds were read for D-121.
    uint256 internal constant FORK_BLOCK = 127_241_534;
    address internal constant SAFE = 0x5e40f4Be2dEF4900Aa7BBe0eb8B7ba733c1Cf069;
    IMorpho internal constant MORPHO = IMorpho(0xD5D960E8C380B724a48AC59E2DfF1b2CB4a1eAee);

    AddMarkets internal script;
    string internal config;
    string internal deployment;
    AddMarkets.Added internal added;
    AddMarkets.Batch internal b;
    IRiskManager internal risk;
    TimelockController internal timelock;

    function setUp() public {
        vm.createSelectFork(vm.envOr("MONAD_RPC_URL", string("https://rpc.monad.xyz")), FORK_BLOCK);
        script = new AddMarkets();
        config = vm.readFile("config/monad-chainlink.json");
        deployment = vm.readFile("deployments/monad.json");
        risk = IRiskManager(vm.parseJsonAddress(deployment, ".riskManager"));
        timelock = TimelockController(payable(vm.parseJsonAddress(deployment, ".timelock")));
        added = script.add(config);
        b = script.batch(config, deployment, added);
    }

    function test_eachOracleReadsItsFeedAndEachMarketExists() public view {
        assertEq(added.ids.length, 8);
        for (uint256 i; i < added.ids.length; ++i) {
            string memory at = string.concat(".markets[", vm.toString(i), "]");
            IChainlinkFeed feed = IChainlinkFeed(vm.parseJsonAddress(config, string.concat(at, ".feed")));
            (, int256 answer,,,) = feed.latestRoundData();
            (uint256 priceE8,,,,,,) = ISessionOracle(added.oracles[i]).snapshot();
            assertEq(priceE8, uint256(answer));
            assertEq(MORPHO.idToMarketParams(added.ids[i]).oracle, added.oracles[i]);
        }
    }

    function test_batchNeedsTheSafeAndTheDelay() public {
        assertEq(b.targets.length, 2 * 8 + 5);
        vm.expectRevert();
        timelock.scheduleBatch(b.targets, b.values, b.payloads, 0, keccak256("x"), 2 days);

        vm.prank(SAFE);
        timelock.scheduleBatch(b.targets, b.values, b.payloads, 0, keccak256("x"), 2 days);
        vm.prank(SAFE);
        vm.expectRevert();
        timelock.executeBatch(b.targets, b.values, b.payloads, 0, keccak256("x"));
    }

    function test_afterTheDelayNewMarketsOpenAndOldOnesOnlyClose() public {
        _scheduleAndExecute();

        for (uint256 i; i < added.ids.length; ++i) {
            IRiskManager.MarketConfig memory c = risk.config(added.ids[i]);
            assertTrue(c.enabled);
            assertEq(c.oracle, added.oracles[i]);
            (uint32 minAge, uint32 cap) = risk.oracleAgeBounds(added.ids[i]);
            assertEq(minAge, 600);
            assertEq(cap, 129_600);
        }
        for (uint256 i; i < 5; ++i) {
            Id old = _oldMarket(i);
            assertFalse(risk.config(old).enabled);
            vm.expectRevert(abi.encodeWithSelector(IRiskManager.MarketNotEnabled.selector, old));
            risk.checkOpen(old, address(0xBEEF), 0);
        }
    }

    function test_aNewMarketPassesTheOpenCheckWithAFreshPrice() public {
        _scheduleAndExecute();
        IChainlinkFeed feed = IChainlinkFeed(vm.parseJsonAddress(config, ".markets[0].feed"));
        (uint80 round, int256 answer,,,) = feed.latestRoundData();
        vm.mockCall(
            address(feed),
            abi.encodeCall(IChainlinkFeed.latestRoundData, ()),
            abi.encode(round, answer, block.timestamp, block.timestamp, round)
        );
        (,,, Session session,,, bool stale) = ISessionOracle(added.oracles[0]).snapshot();
        assertFalse(stale);
        assertTrue(session != Session.Closed);
        risk.checkOpen(added.ids[0], address(0xBEEF), 0);
    }

    function test_deploymentFileKeepsOldMarketsAndAddsNewOnes() public view {
        uint256 before = _count(deployment);
        string memory updated = script.updatedDeployment(config, deployment, added);
        vm.parseJson(updated);
        assertEq(
            vm.parseJsonBytes32(updated, ".markets[0].marketId"),
            vm.parseJsonBytes32(deployment, ".markets[0].marketId")
        );
        assertEq(vm.parseJsonBytes32(updated, _at(before, ".marketId")), Id.unwrap(added.ids[0]));
        assertEq(vm.parseJsonString(updated, _at(before + 7, ".symbol")), "TSLA");
        assertEq(vm.parseJsonString(updated, _at(before + 7, ".side")), "short");
        assertEq(
            vm.parseJsonAddress(updated, _at(before + 7, ".loanToken")),
            vm.parseJsonAddress(config, ".markets[7].stock")
        );
        assertEq(vm.parseJsonAddress(updated, ".timelock"), address(timelock));
    }

    function test_safeFileCallsTheTimelock() public view {
        bytes memory data =
            abi.encodeCall(TimelockController.scheduleBatch, (b.targets, b.values, b.payloads, 0, 0, 2 days));
        string memory file = script.safeBatch("SC-90 schedule", address(timelock), data);
        assertEq(vm.parseJsonString(file, ".chainId"), "143");
        assertEq(vm.parseJsonAddress(file, ".transactions[0].to"), address(timelock));
        assertEq(vm.parseJsonBytes(file, ".transactions[0].data"), data);
    }

    function _scheduleAndExecute() internal {
        vm.prank(SAFE);
        timelock.scheduleBatch(b.targets, b.values, b.payloads, 0, 0, 2 days);
        vm.warp(block.timestamp + 2 days);
        vm.prank(SAFE);
        timelock.executeBatch(b.targets, b.values, b.payloads, 0, 0);
    }

    function _oldMarket(uint256 i) internal view returns (Id) {
        return Id.wrap(vm.parseJsonBytes32(deployment, string.concat(".markets[", vm.toString(i), "].marketId")));
    }

    function _count(string memory json) internal view returns (uint256 n) {
        while (vm.keyExistsJson(json, _at(n, ""))) ++n;
    }

    function _at(uint256 i, string memory field) internal pure returns (string memory) {
        return string.concat(".markets[", vm.toString(i), "]", field);
    }
}
