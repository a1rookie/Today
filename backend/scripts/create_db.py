"""
创建 PostgreSQL 数据库的脚本
"""
import asyncio
import asyncpg


async def create_database():
    """创建 workspace 数据库"""
    try:
        # 连接到默认的 postgres 数据库
        conn = await asyncpg.connect(
            host='localhost',
            port=5432,
            user='postgres',
            password='Admin@123',
            database='postgres'
        )
        
        # 检查数据库是否存在
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = 'workspace'"
        )
        
        if exists:
            print("数据库 'workspace' 已存在")
        else:
            # 创建数据库
            await conn.execute('CREATE DATABASE workspace')
            print("数据库 'workspace' 创建成功")
        
        await conn.close()
        
    except Exception as e:
        print(f"创建数据库失败: {e}")
        raise


if __name__ == "__main__":
    asyncio.run(create_database())
