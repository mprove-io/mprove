import type { BridgeTab } from '#backend/drizzle/postgres/tables/bridges';
import { EMPTY_STRUCT_ID } from '#common/constants/top';

export function clearBranchBridgeStructs(item: {
  branchBridges: BridgeTab[];
}): void {
  let { branchBridges } = item;

  branchBridges.forEach(bridge => {
    bridge.structId = EMPTY_STRUCT_ID;
    bridge.needValidate = true;
  });
}
