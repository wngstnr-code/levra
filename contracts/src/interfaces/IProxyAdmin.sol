// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// The OpenZeppelin ProxyAdmin that can upgrade an xStock proxy.
interface IProxyAdmin {
    function owner() external view returns (address);
}
