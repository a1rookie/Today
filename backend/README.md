# Workspace Backend API

基于 FastAPI 的用户系统和数据同步后端服务。

## 功能特性

- ✅ 用户注册/登录（支持短信验证码）
- ✅ JWT Token 认证
- ✅ 每日记录数据同步
- ✅ 多设备数据同步
- ✅ 短信防刷机制
- ✅ PostgreSQL 数据库
- ✅ Redis 缓存

## 技术栈

- **FastAPI** - 现代异步 Web 框架
- **SQLAlchemy 2.0** - 异步 ORM
- **PostgreSQL** - 数据库
- **Redis** - 缓存和验证码存储
- **Alembic** - 数据库迁移
- **JWT** - 身份认证
- **Aliyun SMS** - 短信服务

## 快速开始

### 1. 安装依赖

```bash
cd backend
uv sync
```

### 2. 配置环境变量

复制 `.env.example` 到 `.env` 并修改配置：

```bash
cp .env.example .env
```

### 3. 初始化数据库

```bash
# 创建数据库迁移
uv run alembic revision --autogenerate -m "初始化数据库"

# 执行迁移
uv run alembic upgrade head
```

### 4. 启动服务

```bash
uv run python main.py
```

服务默认运行在 http://localhost:8000

API 文档：http://localhost:8000/docs

## API 端点

### 认证相关

- `POST /api/v1/auth/send-sms` - 发送短信验证码
- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/me` - 获取当前用户信息

### 每日记录

- `GET /api/v1/daily-records/` - 获取所有记录
- `GET /api/v1/daily-records/{date}` - 获取指定日期记录
- `POST /api/v1/daily-records/` - 创建/更新记录
- `PATCH /api/v1/daily-records/{date}` - 更新记录
- `POST /api/v1/daily-records/sync` - 批量同步记录

## 数据库结构

### users 表

- 用户基本信息
- 手机号、密码、昵称
- 创建时间、最后登录时间

### daily_records 表

- 每日记录内容
- 关联用户 ID
- 支持多设备同步

### sms_logs 表

- 短信发送日志
- 防刷和审计

## 开发规范

遵循 [后端开发硬约束](../后端开发硬约束.md) 中的所有规范。
