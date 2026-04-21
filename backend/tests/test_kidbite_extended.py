"""KidBite extended feature tests:
- Extended registration (parent_email, parent_phone, known_allergens)
- Weekly plan template and my-weekly-plan
- Nutrition stats (today + week)
- Meal slot field on meal-logs
- Profile patch for extended fields
"""
import uuid
import pytest
from conftest import BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD


VALID_SLOTS = ["early_morning", "breakfast", "lunch", "evening_snack", "dinner"]
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


# ---- Extended Registration ----
class TestExtendedRegister:
    def test_register_with_extended_fields(self, api_client):
        email = f"ext_{uuid.uuid4().hex[:8]}@example.com"
        payload = {
            "email": email,
            "password": "password123",
            "baby_name": "Luna",
            "baby_age_months": 9,
            "parent_email": f"parent_{uuid.uuid4().hex[:6]}@example.com",
            "parent_phone": "+15551234567",
            "known_allergens": ["peanut", "egg"],
        }
        r = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert r.status_code == 200, r.text
        j = r.json()
        u = j["user"]
        assert u["parent_email"] == payload["parent_email"].lower()
        assert u["parent_phone"] == "+15551234567"
        assert u["known_allergens"] == ["peanut", "egg"]
        assert u["onboarded"] is True
        # auth/me reflects data
        h = {"Authorization": f"Bearer {j['access_token']}"}
        me = api_client.get(f"{BASE_URL}/api/auth/me", headers=h).json()
        assert me["parent_email"] == payload["parent_email"].lower()
        assert me["known_allergens"] == ["peanut", "egg"]

    def test_register_minimal_still_works(self, api_client):
        email = f"min_{uuid.uuid4().hex[:8]}@example.com"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "password123",
            "baby_name": "Min", "baby_age_months": 7,
        })
        assert r.status_code == 200, r.text
        u = r.json()["user"]
        # fallback parent_email = same email when not provided
        assert u["parent_email"] == email
        assert u["known_allergens"] == []


# ---- Profile patch for extended fields ----
class TestProfilePatchExtended:
    def test_patch_extended_fields(self, api_client, auth_headers):
        new_phone = "+19998887777"
        new_allergens = ["soy", "wheat", "sesame"]
        r = api_client.patch(f"{BASE_URL}/api/auth/profile", json={
            "parent_email": "NewParent@Example.com",
            "parent_phone": new_phone,
            "known_allergens": new_allergens,
            "onboarded": True,
        }, headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["parent_email"] == "newparent@example.com"
        assert j["parent_phone"] == new_phone
        assert j["known_allergens"] == new_allergens
        assert j["onboarded"] is True
        # persisted
        me = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers).json()
        assert me["parent_phone"] == new_phone
        assert me["known_allergens"] == new_allergens


# ---- Weekly plan templates ----
class TestWeeklyPlanTemplate:
    def test_template_for_admin(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/weekly-plan/template", headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert "bracket" in j and j["bracket"]
        assert j["slots"] == VALID_SLOTS
        # labels/times/emojis cover all slots
        for s in VALID_SLOTS:
            assert s in j["slot_labels"]
            assert s in j["slot_times"]
            assert s in j["slot_emojis"]
        plan = j["plan"]
        assert set(plan.keys()) == set(DAYS), f"Expected 7 days, got {list(plan.keys())}"
        # every day has all 5 slots
        for day in DAYS:
            assert set(plan[day].keys()) == set(VALID_SLOTS), f"{day} slots mismatch"
            for slot in VALID_SLOTS:
                foods = plan[day][slot]
                assert isinstance(foods, list)
                if foods:
                    # food is hydrated with emoji, name, id
                    f = foods[0]
                    for k in ["id", "name", "emoji", "category"]:
                        assert k in f, f"food missing {k}: {f}"

    def test_template_bracket_changes_with_age(self, api_client, auth_headers):
        # set baby_age to 7 → bracket 6-8 months
        api_client.patch(f"{BASE_URL}/api/auth/profile",
                         json={"baby_age_months": 7}, headers=auth_headers)
        r1 = api_client.get(f"{BASE_URL}/api/weekly-plan/template", headers=auth_headers)
        assert r1.json()["bracket"] == "6-8 months"
        # set baby_age to 10 → bracket 9-11 months
        api_client.patch(f"{BASE_URL}/api/auth/profile",
                         json={"baby_age_months": 10}, headers=auth_headers)
        r2 = api_client.get(f"{BASE_URL}/api/weekly-plan/template", headers=auth_headers)
        assert r2.json()["bracket"] == "9-11 months"
        # set baby_age to 14 → bracket 12+ months
        api_client.patch(f"{BASE_URL}/api/auth/profile",
                         json={"baby_age_months": 14}, headers=auth_headers)
        r3 = api_client.get(f"{BASE_URL}/api/weekly-plan/template", headers=auth_headers)
        assert r3.json()["bracket"] == "12+ months"


# ---- My weekly plan (custom) ----
class TestMyWeeklyPlan:
    def test_put_and_get_my_plan(self, api_client, auth_headers):
        # start with template to get food ids
        t = api_client.get(f"{BASE_URL}/api/weekly-plan/template",
                           headers=auth_headers).json()
        # extract raw ids from template plan (first food per slot)
        raw = {}
        for day in DAYS:
            raw[day] = {}
            for slot in VALID_SLOTS:
                foods = t["plan"][day][slot]
                raw[day][slot] = [f["id"] for f in foods]
        # save
        r = api_client.put(f"{BASE_URL}/api/my-weekly-plan",
                           json={"plan": raw}, headers=auth_headers)
        assert r.status_code == 200
        assert r.json().get("ok") is True
        # get
        g = api_client.get(f"{BASE_URL}/api/my-weekly-plan", headers=auth_headers)
        assert g.status_code == 200
        body = g.json()
        assert body["plan"] is not None
        # hydrated: Monday breakfast foods include objects with 'emoji' & 'name'
        mon_bf = body["plan"]["Monday"]["breakfast"]
        if raw["Monday"]["breakfast"]:
            assert len(mon_bf) >= 1
            assert "emoji" in mon_bf[0] and "name" in mon_bf[0]
        # raw is returned
        assert body["raw"]["Monday"]["breakfast"] == raw["Monday"]["breakfast"]

    def test_get_my_plan_when_none(self, api_client):
        # register a fresh user with no saved plan
        email = f"noplan_{uuid.uuid4().hex[:8]}@example.com"
        reg = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "password123",
            "baby_name": "X", "baby_age_months": 6,
        }).json()
        h = {"Authorization": f"Bearer {reg['access_token']}"}
        g = api_client.get(f"{BASE_URL}/api/my-weekly-plan", headers=h)
        assert g.status_code == 200
        assert g.json() == {"plan": None}


# ---- Nutrition stats ----
class TestNutritionStats:
    def test_today_nutrition_structure(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/stats/today-nutrition",
                           headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        for k in ["calories", "protein_g", "carbs_g", "fat_g",
                  "targets", "slots_completed", "meals_logged"]:
            assert k in j, f"missing {k}"
        for k in ["calories", "protein_g", "carbs_g", "fat_g"]:
            assert k in j["targets"]
        assert isinstance(j["slots_completed"], list)
        assert isinstance(j["meals_logged"], int)

    def test_week_nutrition_structure(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/stats/week-nutrition",
                           headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert "days" in j and len(j["days"]) == 7
        for d in j["days"]:
            assert "date" in d and "day" in d and "calories" in d and "meals" in d


# ---- Meal-log meal_slot field ----
class TestMealLogSlot:
    def test_create_log_with_meal_slot(self, api_client, auth_headers):
        foods = api_client.get(f"{BASE_URL}/api/foods").json()
        fid = foods[0]["id"]
        payload = {
            "portion_size": "medium",
            "texture": "mashed",
            "notes": "TEST_slot",
            "reaction_type": "none",
            "meal_slot": "breakfast",
            "food_ids": [fid],
        }
        r = api_client.post(f"{BASE_URL}/api/meal-logs", json=payload,
                            headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["meal_slot"] == "breakfast"
        log_id = j["id"]
        # list shows meal_slot
        logs = api_client.get(f"{BASE_URL}/api/meal-logs",
                              headers=auth_headers).json()
        created = [l for l in logs if l["id"] == log_id][0]
        assert created["meal_slot"] == "breakfast"
        # today-nutrition slots_completed contains "breakfast"
        today = api_client.get(f"{BASE_URL}/api/stats/today-nutrition",
                               headers=auth_headers).json()
        assert "breakfast" in today["slots_completed"]
        assert today["calories"] > 0
        # cleanup
        api_client.delete(f"{BASE_URL}/api/meal-logs/{log_id}", headers=auth_headers)

    def test_create_log_without_slot_still_ok(self, api_client, auth_headers):
        foods = api_client.get(f"{BASE_URL}/api/foods").json()
        r = api_client.post(f"{BASE_URL}/api/meal-logs", json={
            "portion_size": "small", "texture": "puree",
            "notes": "TEST_noslot", "reaction_type": "none",
            "food_ids": [foods[0]["id"]],
        }, headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["meal_slot"] is None
        api_client.delete(f"{BASE_URL}/api/meal-logs/{r.json()['id']}",
                          headers=auth_headers)
