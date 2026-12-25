import type { Workspace, WorkspaceRegistry } from '@deepseek-ai/dsh-workspace'
import type { ValueSchemaSpec } from '@deepseek-ai/dsh-tools'

/**
 * Workspace 实体 → 模型可见 JSON 的纯投影。
 * 品牌类型（WorkspaceId / SessionId）在运行时就是字符串，这里统一 String() 化，
 * 避免把品牌对象漏进 JSON 序列化。
 */
export interface WorkspaceProjection {
  id: string
  path: string
  title: string
  createdAt: string
  updatedAt: string
  sessionCount: number
  sessionIds: string[]
}

/** 工作区默认环境的主目录：0.4.0 起 Workspace 不再持有 path，目录由 environments 表给出。 */
export function workspaceDirectory(registry: WorkspaceRegistry, ws: Workspace): string {
  return registry.environments.mainDirectory(ws.defaultEnvironmentId)
}

/** 目录存在性实时检查：与旧 Workspace.status() 同语义（ok / missing-dir）。
 * 0.4.0 起 Workspace.status() 已移除，改由 registry.environments.unavailable 检查主目录。 */
export async function workspaceStatus(registry: WorkspaceRegistry, ws: Workspace): Promise<'ok' | 'missing-dir'> {
  try {
    const unavailable = await registry.environments.unavailable([{ kind: 'dir', path: workspaceDirectory(registry, ws) }])
    return unavailable.length > 0 ? 'missing-dir' : 'ok'
  } catch {
    return 'missing-dir'
  }
}

/** 把 registry 实体投影为稳定的模型可见对象（不含实时的目录 status）。 */
export function projectWorkspace(registry: WorkspaceRegistry, ws: Workspace): WorkspaceProjection {
  return {
    id: String(ws.id),
    path: workspaceDirectory(registry, ws),
    title: ws.title,
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
    sessionCount: ws.sessionIds.length,
    sessionIds: ws.sessionIds.map((id) => String(id)),
  }
}

/**
 * workspace 对象的共享 output schema（status 为可选字段）。
 * 用 as const satisfies 保持精确字面量类型，让 defineTool 的 InferValue 推断出
 * 具体的 workspace 形状，而不是退化为宽泛的 JsonValue。所有工具共用这一份。
 */
export const WORKSPACE_OBJECT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string', required: true, description: '稳定的工作区记录 id。' },
    path: { type: 'string', required: true, description: '规范化后的目录绝对路径。' },
    title: { type: 'string', required: true, description: '显示标题。' },
    createdAt: { type: 'string', required: true, description: 'ISO-8601 创建时间。' },
    updatedAt: { type: 'string', required: true, description: 'ISO-8601 最近一次持久化变更时间。' },
    sessionCount: { type: 'integer', required: true, description: '关联会话数量。' },
    sessionIds: { type: 'array', items: { type: 'string' }, required: true, description: '关联会话 id 列表。' },
    status: { type: 'string', enum: ['ok', 'missing-dir'], description: '目录当前是否存在的实时检查结果。' },
  },
} as const satisfies ValueSchemaSpec
