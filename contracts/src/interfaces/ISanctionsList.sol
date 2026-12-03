// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// The sanctions list the xStocks check on Monad and X Layer.
interface ISanctionsList {
    function isSanctioned(address account) external view returns (bool);
    function owner() external view returns (address);
}
