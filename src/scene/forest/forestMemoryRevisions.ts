const revisions = {
  "task-5": ["梳理团队协作流程", "梳理装置制作流程", "01", "白板上的装置制作流程草图"],
  "demo-dollhouse-task-5": ["确认箱屋开合交互", "确认箱屋开合交互", "02", "合拢后的箱屋 3D 模型"],
  "demo-pond-task-5": ["规划海岛建设节点", "物料组件安装", "03", "工作台上的物料组件与安装工具"],
  "archive-task-0": ["完成导览信息层级", "规划导览信息层级", "04", "两张导览信息层级手稿"],
  "archive-task-1": ["交付标识图形方案", "交付初步标识图形方案", "06", "青绿色底上的白色标识方案"],
  "archive-task-2": ["整理植物观察档案", "白模渲染", "10", "带有道路和绿化的场地模型渲染"],
  "archive-task-3": ["完成公共花坛布局", "完成公共花坛布局规划", "09", "公共花坛布局的建模画面"],
  "archive-task-4": ["完成展签版式", "完成高保真关键帧界面", "08", "高保真界面与关键帧设计总览"],
  "archive-task-5": ["归档展览互动流程", "归档展览互动流程", "07", "展览互动流程图"],
  "archive-task-6": ["完成活动视觉物料", "用3D打印机完成物料", "11", "摆放在桌面上的白色 3D 打印物料"],
  "archive-task-7": ["提交摊位动线方案", "提交交通动线方案", "12", "标注三条路线的交通动线图"],
  "archive-task-8": ["完成导览信息层级", "绘制草图", "13", "场地平面图和手绘草图"],
} as const;

export function forestMemoryRevision(taskId: string, title: string) {
  const id = taskId
    .replace(/^demo-(dollhouse|pond)-\d+-task-5(?:-\d+)?$/, "demo-$1-task-5")
    .replace(/^(demo-(?:dollhouse|pond)-task-5)-\d+$/, "$1");
  const revision = revisions[id as keyof typeof revisions];
  if (revision && (revision[0] === title || revision[1] === title ||
    demoEnglish(revision[0]) === title || demoEnglish(revision[1]) === title))
    return [revision[0], revision[1], revision[2], demoEnglish(revision[3])] as const;
}
import { demoEnglish } from "@/services/demoEnglish";

