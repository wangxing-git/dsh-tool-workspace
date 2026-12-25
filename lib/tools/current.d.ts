import type { Context } from '@deepseek-ai/cordis';
/**
 * 获取「当前会话目录」对应的已注册工作区（纯只读）。
 * 判定依据：exec.agent.session.header.cwd（canonical 路径）与工作区默认环境主目录精确相等
 * （0.4.0 起 Workspace 不再持有 path，目录改由 registry.environments.mainDirectory 读取），
 * 与 session 插件对「当前工作区」的归属判定保持一致。
 */
export declare function applyGetCurrentTool(ctx: Context): void;
