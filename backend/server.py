from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

from seed_foods import SEED_FOODS
from weekly_plans import get_plan_for_age, MEAL_SLOTS, SLOT_LABELS, SLOT_TIMES, SLOT_EMOJIS

# --- Setup ---
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ACCESS_EXP_DAYS = 30  # mobile app, long-lived

app = FastAPI()
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("babybites")


# --- Helpers ---
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=ACCESS_EXP_DAYS),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> Dict[str, Any]:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# --- Models ---
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    baby_name: str = Field(min_length=1, max_length=40)
    baby_age_months: int = Field(ge=0, le=72)
    parent_email: Optional[EmailStr] = None
    parent_phone: Optional[str] = None
    known_allergens: Optional[List[str]] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    baby_name: str
    baby_age_months: int
    role: str = "user"
    parent_email: Optional[str] = None
    parent_phone: Optional[str] = None
    known_allergens: List[str] = []
    onboarded: bool = False
    nutrition_targets: Optional[Dict[str, float]] = None
    nutrition_mode: str = "who"  # who | pediatrician


class AuthOut(BaseModel):
    access_token: str
    user: UserOut


class FoodOut(BaseModel):
    id: str
    name: str
    emoji: str
    category: str
    nutritional_info: Dict[str, Any]
    serving_tips: List[str]
    is_common_allergen: bool
    age_ready_months: int


class MealLogIn(BaseModel):
    timestamp: Optional[str] = None  # ISO
    meal_slot: Optional[str] = None  # early_morning | breakfast | lunch | evening_snack | dinner
    portion_size: str  # small | medium | large
    texture: str  # puree | mashed | soft | finger
    notes: Optional[str] = ""
    reaction_type: Optional[str] = "none"  # none | mild | moderate | severe
    food_ids: List[str]


class MealLogOut(BaseModel):
    id: str
    user_id: str
    timestamp: str
    meal_slot: Optional[str] = None
    portion_size: str
    texture: str
    notes: str
    reaction_type: str
    food_ids: List[str]
    foods: List[FoodOut] = []


class AllergenTrackerOut(BaseModel):
    id: str
    user_id: str
    food_id: str
    food: Optional[FoodOut] = None
    first_introduced_date: str
    times_introduced: int
    reaction_severity: str


class AllergenUpdateIn(BaseModel):
    reaction_severity: str  # none | mild | moderate | severe


class MealPlanIn(BaseModel):
    scheduled_date: str  # YYYY-MM-DD
    meal_type: str  # breakfast | lunch | dinner | snack
    notes: Optional[str] = ""
    food_ids: List[str]


class MealPlanOut(BaseModel):
    id: str
    user_id: str
    scheduled_date: str
    meal_type: str
    notes: str
    food_ids: List[str]
    foods: List[FoodOut] = []


class ShoppingItem(BaseModel):
    food: FoodOut
    count: int
    plan_ids: List[str]


# --- Utilities ---
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def hydrate_foods(food_ids: List[str]) -> List[Dict[str, Any]]:
    if not food_ids:
        return []
    cur = db.foods.find({"id": {"$in": food_ids}}, {"_id": 0})
    return await cur.to_list(length=1000)


# --- Auth routes ---
@api.post("/auth/register", response_model=AuthOut)
async def register(data: RegisterIn):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(data.password),
        "baby_name": data.baby_name,
        "baby_age_months": data.baby_age_months,
        "parent_email": (data.parent_email or email).lower() if data.parent_email else email,
        "parent_phone": data.parent_phone or "",
        "known_allergens": data.known_allergens or [],
        "onboarded": True,
        "role": "user",
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    token = make_token(user_id, email)
    return AuthOut(
        access_token=token,
        user=UserOut(
            id=user_id,
            email=email,
            baby_name=data.baby_name,
            baby_age_months=data.baby_age_months,
            role="user",
            parent_email=doc["parent_email"],
            parent_phone=doc["parent_phone"],
            known_allergens=doc["known_allergens"],
            onboarded=True,
        ),
    )


def _user_to_out(user: Dict[str, Any]) -> "UserOut":
    return UserOut(
        id=user["id"],
        email=user["email"],
        baby_name=user.get("baby_name", "Baby"),
        baby_age_months=user.get("baby_age_months", 6),
        role=user.get("role", "user"),
        parent_email=user.get("parent_email"),
        parent_phone=user.get("parent_phone", ""),
        known_allergens=user.get("known_allergens", []),
        onboarded=user.get("onboarded", False),
        nutrition_targets=user.get("nutrition_targets"),
        nutrition_mode=user.get("nutrition_mode", "who"),
    )


def _who_targets(age_months: int) -> Dict[str, float]:
    """WHO-aligned daily targets for complementary feeding. Values are indicative
    and should be confirmed with a pediatrician for medical decisions."""
    if age_months < 9:  # 6-8m
        return {"calories": 600, "protein_g": 11, "carbs_g": 95, "fat_g": 30, "iron_mg": 11}
    if age_months < 12:  # 9-11m
        return {"calories": 750, "protein_g": 13, "carbs_g": 110, "fat_g": 35, "iron_mg": 11}
    if age_months < 24:  # 12-23m
        return {"calories": 1000, "protein_g": 16, "carbs_g": 130, "fat_g": 40, "iron_mg": 7}
    return {"calories": 1200, "protein_g": 19, "carbs_g": 130, "fat_g": 45, "iron_mg": 7}


@api.post("/auth/login", response_model=AuthOut)
async def login(data: LoginIn):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = make_token(user["id"], email)
    return AuthOut(access_token=token, user=_user_to_out(user))


@api.get("/auth/me", response_model=UserOut)
async def me(user=Depends(get_current_user)):
    return _user_to_out(user)


@api.post("/auth/logout")
async def logout(user=Depends(get_current_user)):
    return {"ok": True}


@api.patch("/auth/profile", response_model=UserOut)
async def update_profile(
    payload: Dict[str, Any], user=Depends(get_current_user)
):
    update = {}
    if "baby_name" in payload and isinstance(payload["baby_name"], str):
        update["baby_name"] = payload["baby_name"][:40]
    if "baby_age_months" in payload:
        try:
            update["baby_age_months"] = max(0, min(72, int(payload["baby_age_months"])))
        except Exception:
            pass
    if "parent_email" in payload and isinstance(payload["parent_email"], str):
        update["parent_email"] = payload["parent_email"].lower()
    if "parent_phone" in payload and isinstance(payload["parent_phone"], str):
        update["parent_phone"] = payload["parent_phone"][:30]
    if "known_allergens" in payload and isinstance(payload["known_allergens"], list):
        update["known_allergens"] = [str(x) for x in payload["known_allergens"]][:20]
    if "onboarded" in payload:
        update["onboarded"] = bool(payload["onboarded"])
    if "nutrition_targets" in payload and isinstance(payload["nutrition_targets"], dict):
        clean: Dict[str, float] = {}
        for k in ("calories", "protein_g", "carbs_g", "fat_g", "iron_mg"):
            v = payload["nutrition_targets"].get(k)
            if v is not None:
                try:
                    clean[k] = max(0, float(v))
                except Exception:
                    pass
        update["nutrition_targets"] = clean
    if "nutrition_mode" in payload and payload["nutrition_mode"] in ("who", "pediatrician"):
        update["nutrition_mode"] = payload["nutrition_mode"]
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return _user_to_out(updated)


# --- Foods ---
@api.get("/foods", response_model=List[FoodOut])
async def list_foods(q: Optional[str] = None, category: Optional[str] = None,
                     allergen: Optional[bool] = None):
    query = {}
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    if category:
        query["category"] = category
    if allergen is not None:
        query["is_common_allergen"] = allergen
    items = await db.foods.find(query, {"_id": 0}).sort("name", 1).to_list(length=500)
    return items


@api.get("/foods/{food_id}", response_model=FoodOut)
async def get_food(food_id: str):
    item = await db.foods.find_one({"id": food_id}, {"_id": 0})
    if not item:
        raise HTTPException(404, "Food not found")
    return item


# --- Meal Logs ---
@api.post("/meal-logs", response_model=MealLogOut)
async def create_meal_log(data: MealLogIn, user=Depends(get_current_user)):
    log_id = str(uuid.uuid4())
    ts = data.timestamp or now_iso()
    doc = {
        "id": log_id,
        "user_id": user["id"],
        "timestamp": ts,
        "meal_slot": data.meal_slot,
        "portion_size": data.portion_size,
        "texture": data.texture,
        "notes": data.notes or "",
        "reaction_type": data.reaction_type or "none",
        "food_ids": data.food_ids,
        "created_at": now_iso(),
    }
    await db.meal_logs.insert_one(doc)

    # Allergen tracking pipeline
    foods = await hydrate_foods(data.food_ids)
    for food in foods:
        if food.get("is_common_allergen"):
            existing = await db.allergen_tracker.find_one(
                {"user_id": user["id"], "food_id": food["id"]}
            )
            severity = data.reaction_type or "none"
            if existing:
                new_sev = existing.get("reaction_severity", "none")
                # escalate to worst severity seen
                rank = {"none": 0, "mild": 1, "moderate": 2, "severe": 3}
                if rank.get(severity, 0) > rank.get(new_sev, 0):
                    new_sev = severity
                await db.allergen_tracker.update_one(
                    {"id": existing["id"]},
                    {"$set": {"reaction_severity": new_sev},
                     "$inc": {"times_introduced": 1}},
                )
            else:
                await db.allergen_tracker.insert_one({
                    "id": str(uuid.uuid4()),
                    "user_id": user["id"],
                    "food_id": food["id"],
                    "first_introduced_date": ts,
                    "times_introduced": 1,
                    "reaction_severity": severity,
                })

    doc.pop("created_at", None)
    return MealLogOut(**doc, foods=foods)


@api.get("/meal-logs", response_model=List[MealLogOut])
async def list_meal_logs(
    date: Optional[str] = None,
    limit: int = 50,
    user=Depends(get_current_user),
):
    query: Dict[str, Any] = {"user_id": user["id"]}
    if date:
        # date YYYY-MM-DD, filter timestamp starts-with
        query["timestamp"] = {"$regex": f"^{date}"}
    cursor = db.meal_logs.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
    logs = await cursor.to_list(length=limit)
    # hydrate foods
    all_ids = list({fid for log in logs for fid in log.get("food_ids", [])})
    food_map = {f["id"]: f for f in await hydrate_foods(all_ids)}
    result = []
    for log in logs:
        log.pop("created_at", None)
        foods = [food_map[fid] for fid in log.get("food_ids", []) if fid in food_map]
        result.append(MealLogOut(**log, foods=foods))
    return result


@api.delete("/meal-logs/{log_id}")
async def delete_meal_log(log_id: str, user=Depends(get_current_user)):
    res = await db.meal_logs.delete_one({"id": log_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Log not found")
    return {"ok": True}


@api.get("/meal-logs/stats/summary")
async def meal_log_stats(user=Depends(get_current_user)):
    total = await db.meal_logs.count_documents({"user_id": user["id"]})
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_count = await db.meal_logs.count_documents(
        {"user_id": user["id"], "timestamp": {"$regex": f"^{today}"}}
    )
    allergens = await db.allergen_tracker.count_documents({"user_id": user["id"]})
    return {"total_meals": total, "today_meals": today_count, "allergens_tracked": allergens}


# --- Allergen Tracker ---
@api.get("/allergen-tracker", response_model=List[AllergenTrackerOut])
async def list_allergens(user=Depends(get_current_user)):
    items = await db.allergen_tracker.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("first_introduced_date", -1).to_list(200)
    food_ids = [i["food_id"] for i in items]
    food_map = {f["id"]: f for f in await hydrate_foods(food_ids)}
    return [AllergenTrackerOut(**i, food=food_map.get(i["food_id"])) for i in items]


@api.patch("/allergen-tracker/{tracker_id}", response_model=AllergenTrackerOut)
async def update_allergen(tracker_id: str, data: AllergenUpdateIn,
                          user=Depends(get_current_user)):
    res = await db.allergen_tracker.update_one(
        {"id": tracker_id, "user_id": user["id"]},
        {"$set": {"reaction_severity": data.reaction_severity}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Allergen entry not found")
    item = await db.allergen_tracker.find_one({"id": tracker_id}, {"_id": 0})
    food = await db.foods.find_one({"id": item["food_id"]}, {"_id": 0})
    return AllergenTrackerOut(**item, food=food)


# --- Meal Plans ---
@api.post("/meal-plans", response_model=MealPlanOut)
async def create_meal_plan(data: MealPlanIn, user=Depends(get_current_user)):
    plan_id = str(uuid.uuid4())
    doc = {
        "id": plan_id,
        "user_id": user["id"],
        "scheduled_date": data.scheduled_date,
        "meal_type": data.meal_type,
        "notes": data.notes or "",
        "food_ids": data.food_ids,
        "created_at": now_iso(),
    }
    await db.meal_plans.insert_one(doc)
    doc.pop("created_at", None)
    foods = await hydrate_foods(data.food_ids)
    return MealPlanOut(**doc, foods=foods)


@api.get("/meal-plans", response_model=List[MealPlanOut])
async def list_meal_plans(user=Depends(get_current_user)):
    items = await db.meal_plans.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("scheduled_date", 1).to_list(200)
    food_ids = list({fid for p in items for fid in p.get("food_ids", [])})
    food_map = {f["id"]: f for f in await hydrate_foods(food_ids)}
    out = []
    for p in items:
        p.pop("created_at", None)
        foods = [food_map[fid] for fid in p.get("food_ids", []) if fid in food_map]
        out.append(MealPlanOut(**p, foods=foods))
    return out


@api.delete("/meal-plans/{plan_id}")
async def delete_meal_plan(plan_id: str, user=Depends(get_current_user)):
    res = await db.meal_plans.delete_one({"id": plan_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Plan not found")
    return {"ok": True}


@api.post("/meal-plans/{plan_id}/convert", response_model=MealLogOut)
async def convert_plan_to_log(plan_id: str, user=Depends(get_current_user)):
    plan = await db.meal_plans.find_one({"id": plan_id, "user_id": user["id"]})
    if not plan:
        raise HTTPException(404, "Plan not found")
    data = MealLogIn(
        portion_size="medium",
        texture="soft",
        notes=plan.get("notes", ""),
        reaction_type="none",
        food_ids=plan.get("food_ids", []),
    )
    log = await create_meal_log(data, user=user)
    await db.meal_plans.delete_one({"id": plan_id})
    return log


# --- Shopping List Aggregator ---
@api.get("/shopping-list", response_model=List[ShoppingItem])
async def shopping_list(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    plans = await db.meal_plans.find(
        {"user_id": user["id"], "scheduled_date": {"$gte": today}},
        {"_id": 0},
    ).to_list(200)
    agg: Dict[str, Dict[str, Any]] = {}
    for p in plans:
        for fid in p.get("food_ids", []):
            if fid not in agg:
                agg[fid] = {"count": 0, "plan_ids": []}
            agg[fid]["count"] += 1
            agg[fid]["plan_ids"].append(p["id"])
    food_map = {f["id"]: f for f in await hydrate_foods(list(agg.keys()))}
    out: List[ShoppingItem] = []
    for fid, info in agg.items():
        if fid in food_map:
            out.append(ShoppingItem(food=food_map[fid], count=info["count"],
                                     plan_ids=info["plan_ids"]))
    out.sort(key=lambda x: x.food.name)
    return out


# --- Weekly Plan / Nutrition / Custom Plan ---

@api.get("/weekly-plan/template")
async def weekly_plan_template(user=Depends(get_current_user)):
    age = user.get("baby_age_months", 6)
    data = get_plan_for_age(age)
    # hydrate food_ids
    all_ids = set()
    for day in data["plan"].values():
        for slot in day.values():
            for fid in slot:
                all_ids.add(fid)
    foods = await hydrate_foods(list(all_ids))
    food_map = {f["id"]: f for f in foods}
    hydrated = {}
    for day, slots in data["plan"].items():
        hydrated[day] = {
            slot: [food_map[fid] for fid in fids if fid in food_map]
            for slot, fids in slots.items()
        }
    return {
        "bracket": data["bracket"],
        "slots": MEAL_SLOTS,
        "slot_labels": SLOT_LABELS,
        "slot_times": SLOT_TIMES,
        "slot_emojis": SLOT_EMOJIS,
        "plan": hydrated,
    }


@api.get("/my-weekly-plan")
async def get_my_plan(user=Depends(get_current_user)):
    doc = await db.user_plans.find_one({"user_id": user["id"]}, {"_id": 0})
    if not doc:
        return {"plan": None}
    all_ids = set()
    for day in doc["plan"].values():
        for slot in day.values():
            for fid in slot:
                all_ids.add(fid)
    foods = await hydrate_foods(list(all_ids))
    food_map = {f["id"]: f for f in foods}
    hydrated = {}
    for day, slots in doc["plan"].items():
        hydrated[day] = {
            slot: [food_map[fid] for fid in fids if fid in food_map]
            for slot, fids in slots.items()
        }
    return {"plan": hydrated, "raw": doc["plan"]}


@api.put("/my-weekly-plan")
async def save_my_plan(payload: Dict[str, Any], user=Depends(get_current_user)):
    plan = payload.get("plan") or {}
    await db.user_plans.update_one(
        {"user_id": user["id"]},
        {"$set": {"user_id": user["id"], "plan": plan, "updated_at": now_iso()}},
        upsert=True,
    )
    return {"ok": True}


@api.get("/stats/today-nutrition")
async def today_nutrition(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    logs = await db.meal_logs.find(
        {"user_id": user["id"], "timestamp": {"$regex": f"^{today}"}},
        {"_id": 0},
    ).to_list(200)

    portion_mul = {"small": 0.6, "medium": 1.0, "large": 1.4}
    all_ids = list({fid for log in logs for fid in log.get("food_ids", [])})
    foods = await hydrate_foods(all_ids)
    food_map = {f["id"]: f for f in foods}

    cals = prot = carbs = fat = iron = 0.0
    slots_done = set()
    for log in logs:
        mul = portion_mul.get(log.get("portion_size", "medium"), 1.0)
        # each food contributes a serving (~60g)
        portion_g = 60 * mul
        for fid in log.get("food_ids", []):
            f = food_map.get(fid)
            if not f:
                continue
            ni = f.get("nutritional_info", {})
            cals += ni.get("calories_per_100g", 0) * portion_g / 100
            prot += ni.get("protein_g", 0) * portion_g / 100
            carbs += ni.get("carbs_g", 0) * portion_g / 100
            fat += ni.get("fat_g", 0) * portion_g / 100
            iron += ni.get("iron_mg", 0) * portion_g / 100
        if log.get("meal_slot"):
            slots_done.add(log["meal_slot"])

    age = user.get("baby_age_months", 9)
    mode = user.get("nutrition_mode", "who")
    who = _who_targets(age)
    override = user.get("nutrition_targets") or {}
    if mode == "pediatrician" and override:
        target = {**who, **override}
    else:
        target = who

    return {
        "calories": round(cals, 1),
        "protein_g": round(prot, 1),
        "carbs_g": round(carbs, 1),
        "fat_g": round(fat, 1),
        "iron_mg": round(iron, 2),
        "targets": target,
        "mode": mode,
        "slots_completed": sorted(list(slots_done)),
        "meals_logged": len(logs),
    }


@api.get("/stats/week-nutrition")
async def week_nutrition(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc)
    portion_mul = {"small": 0.6, "medium": 1.0, "large": 1.4}
    days = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        dstr = d.strftime("%Y-%m-%d")
        logs = await db.meal_logs.find(
            {"user_id": user["id"], "timestamp": {"$regex": f"^{dstr}"}},
            {"_id": 0},
        ).to_list(200)
        all_ids = list({fid for log in logs for fid in log.get("food_ids", [])})
        foods = await hydrate_foods(all_ids)
        food_map = {f["id"]: f for f in foods}
        cals = 0.0
        for log in logs:
            mul = portion_mul.get(log.get("portion_size", "medium"), 1.0)
            portion_g = 60 * mul
            for fid in log.get("food_ids", []):
                f = food_map.get(fid)
                if not f:
                    continue
                ni = f.get("nutritional_info", {})
                cals += ni.get("calories_per_100g", 0) * portion_g / 100
        days.append({
            "date": dstr,
            "day": d.strftime("%a"),
            "calories": round(cals, 0),
            "meals": len(logs),
        })
    return {"days": days}


# --- Health ---
@api.get("/")
async def root():
    return {"app": "KidBite", "status": "ok"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Startup: seed foods + admin, indexes ---
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.foods.create_index("id", unique=True)
    await db.meal_logs.create_index([("user_id", 1), ("timestamp", -1)])
    await db.meal_plans.create_index([("user_id", 1), ("scheduled_date", 1)])
    await db.allergen_tracker.create_index([("user_id", 1), ("food_id", 1)])

    # Seed foods (overwrite to pick up new fields like iron_mg)
    for f in SEED_FOODS:
        await db.foods.update_one({"id": f["id"]}, {"$set": f}, upsert=True)
    logger.info(f"Seeded {len(SEED_FOODS)} foods")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@babybites.com")
    admin_pw = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_pw),
            "baby_name": "Demo Baby",
            "baby_age_months": 9,
            "role": "admin",
            "created_at": now_iso(),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_pw, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_pw)}},
        )


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
