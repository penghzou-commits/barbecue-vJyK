import os
import json
from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
import pymysql
from pymysql.cursors import DictCursor

app = FastAPI(title="烧烤店点餐系统")

# 菜品默认图片映射
DISH_IMAGE_MAP = {
    "羊肉串": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/58ddf12c-4562-4208-af76-1363082a6339/image_1774428482_1_1.jpg",
    "牛肉串": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/2000ece3-e549-492c-b4bc-d2bbfc6f6520/image_1774428491_1_3.jpg",
    "鸡翅": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/adc7df76-f473-469e-b82b-96dd2072d3b6/image_1774428497_1_1.jpg",
    "鸡腿": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/469339ed-124d-4492-8dc9-99cfc9711a31/image_1774428503_1_1.jpg",
    "肉筋": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/cf14c609-065e-4872-a4c7-dfb38015b7ee/image_1774428511_1_3.jpg",
    "五花肉": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/7d450012-6266-48a0-a2b8-b1f58abcac32/image_1774428517_1_1.jpg",
    "骨肉相连": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/2313eb4e-7ad8-42ac-a88d-10acad80d6d0/image_1774428524_1_1.jpg",
    "烤韭菜": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/d23d9f0d-f016-4f1d-8066-33248f0b29e7/image_1774428529_1_1.jpg",
    "烤茄子": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/f5c26d4c-ae89-4523-b76f-c7d023ab8087/image_1774428536_1_1.jpg",
    "烤玉米": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/ba8a5fa6-18fb-41ce-b185-5380cbbe2cc0/image_1774428541_1_1.jpg",
    "烤金针菇": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/c95a8938-2089-46e4-85ee-1b61a64186f4/image_1774428547_1_1.jpg",
    "烤土豆片": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/205ca97f-8558-4d18-9725-60cb8160d7e9/image_1774428553_1_1.jpg",
    "烤生蚝": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/c8ef66a7-159b-49b7-9b84-9a10f5d06183/image_1774428560_1_1.gif",
    "烤虾": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/cf71969f-8c4b-47cc-894f-cc95f2414109/image_1774428567_1_3.jpg",
    "烤扇贝": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/c508c9b7-13d1-4b6e-8dc8-185dbe5585b8/image_1774428575_1_3.jpg",
    "烤鱿鱼": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/b39f54d2-7c97-417f-9efb-ea6190b275af/image_1774428581_1_1.jpg",
    "烤面筋": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/3d17d8c3-d53d-4836-8625-dd9716f8adb1/image_1774428587_1_1.jpg",
    "烤馒头片": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/ece85084-12c5-4fbf-8a38-75603882a692/image_1774428593_1_1.jpg",
    "烤冷面": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/12f560de-592d-4cd4-9fd8-5bcb7d404fba/image_1774428600_1_1.jpg",
    "啤酒": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/ae8cc8d8-16ac-47e7-8636-f98b3abe7349/image_1774428607_1_1.jpg",
    "可乐": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/c2725eac-0c35-4dc5-8505-4347bb4e4e7e/image_1774428613_1_1.jpg",
    "酸梅汤": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/fc863275-7569-4733-afe7-21ffc37c4086/image_1774428620_1_1.jpg",
    "毛豆": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/5b889851-484b-45b3-8d05-6ed138461b64/image_1774428627_1_1.jpg",
    "花生米": "https://zhiyan-ai-agent-with-1258344702.cos.ap-guangzhou.tencentcos.cn/with/148826f2-f91f-4667-90c5-363b5613f032/image_1774428634_1_1.jpg",
}

# 数据库配置 - 通过环境变量获取
DB_CONFIG = {
    "host": os.environ.get("MYSQL_HOST", "11.142.154.110"),
    "port": int(os.environ.get("MYSQL_PORT", 3306)),
    "user": os.environ.get("MYSQL_USER", "with_hpvcmeuwxmrhdfea"),
    "password": os.environ.get("MYSQL_PASSWORD", "L!Rnxx4@Capn5J"),
    "database": os.environ.get("MYSQL_DATABASE", "tlbvh20k"),
    "charset": "utf8mb4",
    "cursorclass": DictCursor
}


def get_db():
    """获取数据库连接"""
    return pymysql.connect(**DB_CONFIG)


# ========== 数据模型 ==========
class DishCreate(BaseModel):
    name: str
    price: float
    category: str = "烤串"
    image_url: str = ""

class DishUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    is_active: Optional[int] = None
    image_url: Optional[str] = None

class OrderItemCreate(BaseModel):
    dish_name: str
    price: float
    quantity: int

class OrderCreate(BaseModel):
    table_no: str
    remark: str = ""
    items: List[OrderItemCreate]

class OrderStatusUpdate(BaseModel):
    status: str

class OrderAddItems(BaseModel):
    items: List[OrderItemCreate]


# ========== 自定义JSON序列化 ==========
class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        if isinstance(obj, datetime):
            return obj.strftime("%Y-%m-%d %H:%M:%S")
        return super().default(obj)


def serialize_row(row):
    """将数据库行中的Decimal和datetime转换为可序列化类型"""
    if row is None:
        return None
    result = {}
    for key, value in row.items():
        if isinstance(value, Decimal):
            result[key] = float(value)
        elif isinstance(value, datetime):
            result[key] = value.strftime("%Y-%m-%d %H:%M:%S")
        else:
            result[key] = value
    return result


def serialize_rows(rows):
    """批量序列化"""
    return [serialize_row(row) for row in rows]


# ========== 数据库迁移 ==========
@app.on_event("startup")
async def startup_migration():
    """启动时执行数据库迁移：添加image_url字段"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            # 检查image_url字段是否已存在
            cursor.execute(
                "SELECT COUNT(*) as cnt FROM information_schema.COLUMNS "
                "WHERE TABLE_SCHEMA = %s AND TABLE_NAME = 'dishes' AND COLUMN_NAME = 'image_url'",
                (DB_CONFIG["database"],)
            )
            result = cursor.fetchone()
            if result["cnt"] == 0:
                cursor.execute("ALTER TABLE dishes ADD COLUMN image_url VARCHAR(500) DEFAULT '' AFTER category")
                conn.commit()
            
            # 为没有图片的菜品设置默认图片
            cursor.execute("SELECT id, name FROM dishes WHERE image_url IS NULL OR image_url = ''")
            dishes_without_img = cursor.fetchall()
            for dish in dishes_without_img:
                # 匹配菜品名称，支持模糊匹配
                img_url = ""
                for key, url in DISH_IMAGE_MAP.items():
                    if key in dish["name"] or dish["name"] in key:
                        img_url = url
                        break
                if img_url:
                    cursor.execute("UPDATE dishes SET image_url = %s WHERE id = %s", (img_url, dish["id"]))
            conn.commit()
    except Exception as e:
        print(f"数据库迁移出错: {e}")
    finally:
        conn.close()


# ========== 菜品管理接口 ==========
@app.get("/api/dishes")
def get_dishes(category: Optional[str] = None, active_only: bool = False):
    """获取菜品列表"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            sql = "SELECT * FROM dishes WHERE 1=1"
            params = []
            if category:
                sql += " AND category = %s"
                params.append(category)
            if active_only:
                sql += " AND is_active = 1"
            sql += " ORDER BY category, id"
            cursor.execute(sql, params)
            dishes = cursor.fetchall()
            return {"code": 0, "data": serialize_rows(dishes)}
    finally:
        conn.close()


@app.get("/api/dishes/categories")
def get_categories():
    """获取所有分类"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT DISTINCT category FROM dishes ORDER BY category")
            categories = [row["category"] for row in cursor.fetchall()]
            return {"code": 0, "data": categories}
    finally:
        conn.close()


@app.post("/api/dishes")
def create_dish(dish: DishCreate):
    """新增菜品"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            # 如果没有提供图片，尝试从默认映射中查找
            image_url = dish.image_url
            if not image_url:
                for key, url in DISH_IMAGE_MAP.items():
                    if key in dish.name or dish.name in key:
                        image_url = url
                        break
            cursor.execute(
                "INSERT INTO dishes (name, price, category, image_url) VALUES (%s, %s, %s, %s)",
                (dish.name, dish.price, dish.category, image_url)
            )
            conn.commit()
            return {"code": 0, "msg": "添加成功", "data": {"id": cursor.lastrowid}}
    finally:
        conn.close()


@app.put("/api/dishes/{dish_id}")
def update_dish(dish_id: int, dish: DishUpdate):
    """更新菜品"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            updates = []
            params = []
            if dish.name is not None:
                updates.append("name = %s")
                params.append(dish.name)
            if dish.price is not None:
                updates.append("price = %s")
                params.append(dish.price)
            if dish.category is not None:
                updates.append("category = %s")
                params.append(dish.category)
            if dish.is_active is not None:
                updates.append("is_active = %s")
                params.append(dish.is_active)
            if dish.image_url is not None:
                updates.append("image_url = %s")
                params.append(dish.image_url)
            if not updates:
                raise HTTPException(status_code=400, detail="没有需要更新的字段")
            params.append(dish_id)
            sql = f"UPDATE dishes SET {', '.join(updates)} WHERE id = %s"
            cursor.execute(sql, params)
            conn.commit()
            return {"code": 0, "msg": "更新成功"}
    finally:
        conn.close()


@app.delete("/api/dishes/{dish_id}")
def delete_dish(dish_id: int):
    """删除菜品"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM dishes WHERE id = %s", (dish_id,))
            conn.commit()
            return {"code": 0, "msg": "删除成功"}
    finally:
        conn.close()


# ========== 订单管理接口 ==========
@app.get("/api/orders")
def get_orders(status: Optional[str] = None, table_no: Optional[str] = None):
    """获取订单列表"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            sql = "SELECT * FROM orders WHERE 1=1"
            params = []
            if status:
                sql += " AND status = %s"
                params.append(status)
            if table_no:
                sql += " AND table_no = %s"
                params.append(table_no)
            sql += " ORDER BY created_at DESC"
            cursor.execute(sql, params)
            orders = serialize_rows(cursor.fetchall())
            # 获取每个订单的明细
            for order in orders:
                cursor.execute(
                    "SELECT * FROM order_items WHERE order_id = %s",
                    (order["id"],)
                )
                order["items"] = serialize_rows(cursor.fetchall())
            return {"code": 0, "data": orders}
    finally:
        conn.close()


@app.get("/api/orders/{order_id}")
def get_order(order_id: int):
    """获取订单详情"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT * FROM orders WHERE id = %s", (order_id,))
            order = cursor.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="订单不存在")
            order = serialize_row(order)
            cursor.execute(
                "SELECT * FROM order_items WHERE order_id = %s",
                (order_id,)
            )
            order["items"] = serialize_rows(cursor.fetchall())
            return {"code": 0, "data": order}
    finally:
        conn.close()


@app.post("/api/orders")
def create_order(order: OrderCreate):
    """创建订单"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            # 计算总价
            total_price = sum(item.price * item.quantity for item in order.items)
            # 创建订单
            cursor.execute(
                "INSERT INTO orders (table_no, total_price, remark) VALUES (%s, %s, %s)",
                (order.table_no, total_price, order.remark)
            )
            order_id = cursor.lastrowid
            # 创建订单项
            for item in order.items:
                subtotal = item.price * item.quantity
                cursor.execute(
                    "INSERT INTO order_items (order_id, dish_name, price, quantity, subtotal) VALUES (%s, %s, %s, %s, %s)",
                    (order_id, item.dish_name, item.price, item.quantity, subtotal)
                )
            conn.commit()
            return {"code": 0, "msg": "下单成功", "data": {"id": order_id, "total_price": total_price}}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


@app.put("/api/orders/{order_id}/status")
def update_order_status(order_id: int, body: OrderStatusUpdate):
    """更新订单状态"""
    valid_statuses = ["pending", "cooking", "served", "paid", "cancelled"]
    if body.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"无效的状态，允许的值: {valid_statuses}")
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                "UPDATE orders SET status = %s WHERE id = %s",
                (body.status, order_id)
            )
            conn.commit()
            return {"code": 0, "msg": "状态更新成功"}
    finally:
        conn.close()


@app.post("/api/orders/{order_id}/items")
def add_order_items(order_id: int, body: OrderAddItems):
    """追加订单项"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            # 检查订单是否存在
            cursor.execute("SELECT * FROM orders WHERE id = %s", (order_id,))
            order = cursor.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="订单不存在")
            if order["status"] in ("paid", "cancelled"):
                raise HTTPException(status_code=400, detail="订单已结账或已取消，无法追加")
            # 追加订单项
            added_total = 0
            for item in body.items:
                subtotal = item.price * item.quantity
                added_total += subtotal
                cursor.execute(
                    "INSERT INTO order_items (order_id, dish_name, price, quantity, subtotal) VALUES (%s, %s, %s, %s, %s)",
                    (order_id, item.dish_name, item.price, item.quantity, subtotal)
                )
            # 更新订单总价
            new_total = float(order["total_price"]) + added_total
            cursor.execute(
                "UPDATE orders SET total_price = %s WHERE id = %s",
                (new_total, order_id)
            )
            conn.commit()
            return {"code": 0, "msg": "追加成功", "data": {"total_price": new_total}}
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


@app.delete("/api/orders/{order_id}")
def delete_order(order_id: int):
    """删除订单"""
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM orders WHERE id = %s", (order_id,))
            conn.commit()
            return {"code": 0, "msg": "删除成功"}
    finally:
        conn.close()


# ========== 根路径重定向 ==========
@app.get("/")
async def root():
    return RedirectResponse(url="/static/index.html")


# ========== 挂载静态文件 ==========
app.mount("/static", StaticFiles(directory="static", html=True), name="static")