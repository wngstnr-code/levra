// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// A wrapped xStock on Monad or X Layer, and the xStock under it. Only the wrapper has `asset`.
interface IXStock {
    function isPaused() external view returns (bool);
    function asset() external view returns (address);
    function owner() external view returns (address);
    function pauser() external view returns (address);
}
