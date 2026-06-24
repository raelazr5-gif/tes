import type { Player } from '../types/player'

async function apiGet(path: string) {
  const res = await fetch(path, { headers: { Accept: 'application/json' } })
  if (!res.ok) return { data: null, error: { message: `HTTP ${res.status}` } }
  return { data: await res.json(), error: null }
}

async function apiPut(path: string, body: unknown) {
  const res = await fetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) return { data: null, error: { message: `HTTP ${res.status}` } }
  return { data: await res.json(), error: null }
}

export const playerService = {
  async upsertPlayer(userId: string, playerData: Partial<Player>) {
    const name = playerData.username || playerData.name || userId
    const payload = { ...playerData, name, user_id: userId, updated_at: new Date().toISOString() }
    const result = await apiPut(`/api/player/${encodeURIComponent(String(name))}`, payload)
    return { data: result.data?.player ?? null, error: result.error }
  },

  async getPlayer(userId: string) {
    const result = await apiGet(`/api/player/${encodeURIComponent(userId)}`)
    return { data: result.data?.player ?? null, error: result.error }
  },

  async updatePlayer(userId: string, updates: Partial<Player>) {
    return playerService.upsertPlayer(userId, updates)
  },

  async getLeaderboard(limit = 10) {
    const result = await apiGet('/api/leaderboard')
    if (result.error) return result
    const leaderboard = (result.data?.leaderboard ?? []).slice(0, limit)
    return { data: leaderboard, error: null }
  },

  async updatePlayerStats(userId: string, stats: {
    exp?: number; hp?: number; stamina?: number; credits?: number; level?: number
  }) {
    return playerService.upsertPlayer(userId, stats)
  },

  async addInventoryItem(userId: string, itemId: string) {
    const { data: player } = await playerService.getPlayer(userId)
    const inventory = player?.inventory ?? []
    if (!inventory.includes(itemId)) inventory.push(itemId)
    return playerService.upsertPlayer(userId, { inventory })
  },

  async completeMission(userId: string, missionId: string) {
    const { data: player } = await playerService.getPlayer(userId)
    const completedMissions = player?.completed_missions ?? []
    if (!completedMissions.includes(missionId)) completedMissions.push(missionId)
    const researchData = player?.research_data ?? {}
    researchData.missionsCompleted = (researchData.missionsCompleted ?? 0) + 1
    return playerService.upsertPlayer(userId, { completed_missions: completedMissions, research_data: researchData })
  },

  async unlockAchievement(userId: string, achievementId: string) {
    const { data: player } = await playerService.getPlayer(userId)
    const achievements = player?.unlocked_achievements ?? []
    if (!achievements.includes(achievementId)) achievements.push(achievementId)
    return playerService.upsertPlayer(userId, { unlocked_achievements: achievements })
  },

  subscribeToPlayer(_userId: string, _callback: (player: Player) => void) {
    return { unsubscribe() {} }
  },
}
