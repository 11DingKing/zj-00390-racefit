# 竞技器材适配系统（RaceFit）

面向竞技自行车队的器材适配与检录系统，同时服务于**教练**和**技师**两个角色。
教练负责运动员建档、人车匹配、器材申请；技师负责器材建档、检录与整改。
检录标准（重量、尺寸、胎压、编号等）集中定义在 `shared/rules.ts`，修改会同时影响两端。

---

## 目录结构

```
.
├── api/              # Express 后端（端口 3001）
│   ├── routes/       # API 路由（athletes/bikes/inspections/...）
│   ├── app.ts        # Express App + 路由挂载
│   ├── server.ts     # 本地开发入口（listen 3001）
│   ├── index.ts      # Vercel Serverless 入口
│   └── db.ts         # SQLite 连接 + 表结构初始化
├── src/              # React 前端（Vite，端口 5173）
│   ├── pages/        # 页面（Coach*/Tech* 按角色区分）
│   ├── components/   # 通用组件
│   ├── hooks/        # 自定义 hooks
│   ├── lib/          # API 客户端、工具函数
│   └── store/        # Zustand 状态（auth）
├── shared/           # 前后端共享
│   ├── types.ts      # 类型定义（Athlete, Bike, Inspection, ...）
│   └── rules.ts      # 检录标准 + 校验函数（教练/技师两端共用）
├── scripts/          # 工程脚本
│   ├── seed.ts       # 填充示例数据
│   ├── validate-data.ts   # 校验数据库字段完整性 & 合理范围
│   └── validate-rules.ts  # 校验检录标准是否写坏
├── data/             # SQLite 数据文件（git 已忽略）
└── package.json
```

---

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化示例数据

首次运行需要先填充示例数据，否则登录时无账号可用：

```bash
npm run db:seed
```

重置数据库（清空 + 重新填充）：

```bash
npm run db:reset
```

示例账号：

| 角色   | 用户名   | 密码     |
| ------ | -------- | -------- |
| 教练   | coach01  | coach123 |
| 技师   | tech01   | tech123  |

### 3. 启动前后端（同时启动）

```bash
npm run dev
```

这会同时拉起：

- **前端** → Vite dev server（http://localhost:5173）
- **后端** → Express + Nodemon（http://localhost:3001），Vite 已配置 `/api` 代理到后端

### 4. 单独启动某一端

```bash
# 仅前端
npm run client:dev

# 仅后端
npm run server:dev
```

---

## 质量检查

所有检查项都可以单独或组合执行，推荐在提交前跑一遍 `npm run quality`。

### 类型检查

```bash
# 全量（src + api + shared + scripts）
npm run typecheck

# 只检查前端
npm run typecheck:src

# 只检查后端
npm run typecheck:api
```

### Lint

```bash
# 全量
npm run lint

# 按目录
npm run lint:src
npm run lint:api
npm run lint:shared
```

### 数据 & 规则校验

这是本项目特有的检查，用于尽早暴露：

- 示例数据字段缺失 / 数值离谱
- 检录标准被改坏（min ≥ max、缺项目、label 为空等）

```bash
# 同时检查数据和规则
npm run validate

# 只检查数据库数据
npm run validate:data

# 只检查 shared/rules.ts 中的检录标准
npm run validate:rules
```

### 一键全量检查

```bash
npm run quality     # lint + typecheck + validate
npm run build       # typecheck + validate + client:build
```

---

## 修改检录标准

检录标准集中在 [shared/rules.ts](./shared/rules.ts)，教练端和技师端都从这里读取。
常见修改场景：

### 调整重量上限

```ts
// shared/rules.ts
export const WEIGHT_RULES = {
  track: { min: 5.0, max: 6.8, label: "场地车限重 ≤ 6.800 kg" },
  road:  { min: 5.0, max: 7.5, label: "公路车限重 ≤ 7.500 kg" },
};
```

改完后务必执行：

```bash
npm run validate:rules   # 确认规则结构没写坏
npm run quality          # 跑一遍全量检查
```

### 新增检录项

1. 在 `shared/types.ts` 的 `InspectionItems` 增加字段
2. 在 `shared/rules.ts` 增加对应规则常量 + `validateXxx()` 函数 + `validateInspection()` 中挂接
3. 在 `api/db.ts` 的 `inspections` 表增加对应列
4. 执行 `npm run db:reset` 重建数据库
5. 前后端页面同步展示

---

## 后端接口速览

| 方法 | 路径                           | 说明                         |
| ---- | ------------------------------ | ---------------------------- |
| POST | /api/auth/login                | 登录                         |
| GET  | /api/athletes                  | 运动员列表                   |
| POST | /api/athletes                  | 新建运动员（教练）           |
| GET  | /api/bikes                     | 器材列表                     |
| POST | /api/bikes                     | 新建器材（技师）             |
| PUT  | /api/bikes/:id                 | 修改器材 / 分配运动员        |
| GET  | /api/inspections               | 检录列表                     |
| POST | /api/inspections               | 创建检录（技师）             |
| PUT  | /api/inspections/:id           | 提交检录结果 / 整改          |
| GET  | /api/stats/*                   | 统计数据（通过率、整改率等） |
| GET  | /api/equipment-requests        | 器材申请列表                 |
| POST | /api/equipment-requests        | 提交申请（教练）             |
| PUT  | /api/equipment-requests/:id    | 审批申请（技师）             |
| GET  | /api/health                    | 健康检查                     |

更多细节见 `api/routes/` 下各路由文件。

---

## 构建

```bash
npm run build
```

产物在 `dist/`。
