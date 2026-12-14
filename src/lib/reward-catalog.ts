import type { NexusReward } from "../types/nexus";
export type RewardDraft = Pick<NexusReward,"name"|"description"|"category"|"cost"|"minimum_level">;
export type RewardRecord = NexusReward & {updated_at:string};
export function validateRewardDraft(raw: RewardDraft): RewardDraft | null {
  const name=raw.name.trim(), description=raw.description?.trim()||null, category=raw.category?.trim()||null;
  if(!name||name.length>120||(description?.length??0)>500||(category?.length??0)>60||
    !Number.isInteger(raw.cost)||raw.cost<0||raw.cost>100000||
    !Number.isInteger(raw.minimum_level)||raw.minimum_level<1||raw.minimum_level>1000) return null;
  return {name,description,category,cost:raw.cost,minimum_level:raw.minimum_level};
}
export function rewardAvailability(reward:NexusReward, profile:{level:number;nexus_coins:number}|null) {
  return !reward.is_active?"archived":!profile?"unknown":profile.level<reward.minimum_level?"level":
    profile.nexus_coins<reward.cost?"coins":"available";
}
