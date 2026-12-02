// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {VmSafe} from "forge-std/Vm.sol";
import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";
import {Id, MarketParams} from "morpho-blue/src/interfaces/IMorpho.sol";
import {MarketParamsLib} from "morpho-blue/src/libraries/MarketParamsLib.sol";
import {IRiskManager} from "../src/interfaces/IRiskManager.sol";
import {Side} from "../src/interfaces/Types.sol";
import {Deploy} from "./Deploy.s.sol";

/// Adds Chainlink markets to a live deployment whose owner is the timelock (SC-90, D-121).
///
/// Step 1, any key: deploys one `ChainlinkSessionOracle` per market and creates the Morpho markets.
/// Step 2, the team Safe: one timelock batch that configures the new markets and disables opening on
/// every other enabled market. Closing never checks `enabled`, so the old markets stay closable.
/// The script writes the batch as Safe Transaction Builder files: schedule now, execute after the delay.
contract AddMarkets is Deploy {
    using MarketParamsLib for MarketParams;

    bytes32 internal constant SALT = keccak256("SC-90 Monad markets on Chainlink feeds");

    struct Added {
        Id[] ids;
        address[] oracles;
    }

    struct Batch {
        address[] targets;
        uint256[] values;
        bytes[] payloads;
    }

    function run() external override {
        string memory config = vm.readFile(vm.envOr("DEPLOY_CONFIG", string("config/monad-chainlink.json")));
        string memory env = vm.envOr("DEPLOY_ENV", string("fork"));
        string memory path = string.concat("deployments/", env, ".json");
        string memory deployment = vm.readFile(path);

        vm.startBroadcast();
        Added memory a = add(config);
        vm.stopBroadcast();

        Batch memory b = batch(config, deployment, a);
        TimelockController timelock = TimelockController(payable(vm.parseJsonAddress(deployment, ".timelock")));
        uint256 delay = timelock.getMinDelay();
        bytes memory schedule =
            abi.encodeCall(TimelockController.scheduleBatch, (b.targets, b.values, b.payloads, 0, SALT, delay));
        bytes memory execute =
            abi.encodeCall(TimelockController.executeBatch, (b.targets, b.values, b.payloads, 0, SALT));

        if (vm.isContext(VmSafe.ForgeContext.ScriptBroadcast) || vm.isContext(VmSafe.ForgeContext.ScriptResume)) {
            vm.writeFile(path, updatedDeployment(config, deployment, a));
            vm.writeFile(
                string.concat("deployments/", env, "-sc90-schedule.json"),
                safeBatch("SC-90 schedule", address(timelock), schedule)
            );
            vm.writeFile(
                string.concat("deployments/", env, "-sc90-execute.json"),
                safeBatch("SC-90 execute", address(timelock), execute)
            );
        }
    }

    /// Oracles and Morpho markets. Needs no role. A market that already exists on Morpho is reused.
    function add(string memory config) public returns (Added memory a) {
        require(vm.parseJsonUint(config, ".chainId") == block.chainid, "config is for another chain");
        ChainConfig memory c = _chain(config);
        require(c.chainlink, "only chainlink markets are added this way");
        uint256 n = _count(config, ".markets");
        a.ids = new Id[](n);
        a.oracles = new address[](n);
        for (uint256 i; i < n; ++i) {
            Plan memory plan = _plan(config, i);
            address oracle = _chainlinkOracle(c, plan);
            MarketParams memory mp = plan.side == Side.Long
                ? MarketParams(c.usdc, plan.stock, oracle, c.irm, plan.lltv)
                : MarketParams(plan.stock, c.usdc, oracle, c.irm, plan.lltv);
            a.ids[i] = mp.id();
            if (c.morpho.idToMarketParams(a.ids[i]).lltv == 0) c.morpho.createMarket(mp);
            a.oracles[i] = oracle;
        }
    }

    /// The calls the timelock makes: configure each new market, then disable opening on the old ones.
    function batch(string memory config, string memory deployment, Added memory a)
        public
        view
        returns (Batch memory b)
    {
        IRiskManager risk = IRiskManager(vm.parseJsonAddress(deployment, ".riskManager"));
        uint32 minOracleAge = uint32(vm.parseJsonUint(config, ".minOracleAge"));
        uint256 n = a.ids.length;
        uint256 old = _count(deployment, ".markets");

        Id[] memory disable = new Id[](old);
        uint256 d;
        for (uint256 i; i < old; ++i) {
            Id id = Id.wrap(vm.parseJsonBytes32(deployment, string.concat(".markets[", vm.toString(i), "].marketId")));
            if (risk.config(id).enabled) disable[d++] = id;
        }

        b.targets = new address[](2 * n + d);
        b.values = new uint256[](2 * n + d);
        b.payloads = new bytes[](2 * n + d);
        for (uint256 i; i < n; ++i) {
            Plan memory plan = _plan(config, i);
            IRiskManager.MarketConfig memory mc = IRiskManager.MarketConfig({
                enabled: true,
                side: plan.side,
                oracle: a.oracles[i],
                softLtvOpen: plan.softOpen,
                softLtvClosed: plan.softClosed,
                maxDeviationBps: plan.maxDeviationBps,
                maxOracleAge: plan.maxOracleAge,
                maxPositionUsd: plan.maxPositionUsd
            });
            b.targets[2 * i] = address(risk);
            b.payloads[2 * i] = abi.encodeCall(IRiskManager.setMarketConfig, (a.ids[i], mc));
            b.targets[2 * i + 1] = address(risk);
            b.payloads[2 * i + 1] =
                abi.encodeCall(IRiskManager.setOracleAgeBounds, (a.ids[i], minOracleAge, uint32(plan.maxFeedAge)));
        }
        for (uint256 j; j < d; ++j) {
            IRiskManager.MarketConfig memory mc = risk.config(disable[j]);
            mc.enabled = false;
            b.targets[2 * n + j] = address(risk);
            b.payloads[2 * n + j] = abi.encodeCall(IRiskManager.setMarketConfig, (disable[j], mc));
        }
    }

    /// The deployment file with the new markets appended after the old ones.
    function updatedDeployment(string memory config, string memory deployment, Added memory a)
        public
        view
        returns (string memory)
    {
        require(_count(deployment, ".markets") > 0, "deployment has no markets");
        address usdc = vm.parseJsonAddress(config, ".usdc");
        string memory entries;
        for (uint256 i; i < a.ids.length; ++i) {
            Plan memory plan = _plan(config, i);
            bool long = plan.side == Side.Long;
            entries = string.concat(
                entries,
                ',{"symbol":"',
                plan.symbol,
                '","side":"',
                long ? "long" : "short",
                '","marketId":"',
                vm.toString(Id.unwrap(a.ids[i])),
                '","oracle":"',
                vm.toString(a.oracles[i]),
                '","collateralToken":"',
                vm.toString(long ? plan.stock : usdc),
                '","loanToken":"',
                vm.toString(long ? usdc : plan.stock),
                '","lltv":"',
                vm.toString(plan.lltv),
                '"}'
            );
        }
        bytes memory raw = bytes(deployment);
        uint256 end = raw.length;
        while (end > 0 && raw[end - 1] != "]") --end;
        require(end > 0, "no markets array");
        bytes memory head = new bytes(end - 1);
        for (uint256 i; i < end - 1; ++i) {
            head[i] = raw[i];
        }
        bytes memory tail = new bytes(raw.length - end + 1);
        for (uint256 i = end - 1; i < raw.length; ++i) {
            tail[i + 1 - end] = raw[i];
        }
        return string.concat(string(head), entries, string(tail));
    }

    /// One call in the JSON format of the Safe Transaction Builder.
    function safeBatch(string memory name, address to, bytes memory data) public view returns (string memory) {
        return string.concat(
            '{"version":"1.0","chainId":"',
            vm.toString(block.chainid),
            '","meta":{"name":"',
            name,
            '"},"transactions":[{"to":"',
            vm.toString(to),
            '","value":"0","data":"',
            vm.toString(data),
            '"}]}'
        );
    }
}
