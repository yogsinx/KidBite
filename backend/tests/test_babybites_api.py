"""BabyBites backend end-to-end API tests"""
import os
import uuid
import pytest
import requests
from datetime import datetime, timezone, timedelta

from conftest import BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD


# ---------------- Health ----------------
def test_root(api_client):
    r = api_client.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    body = r.json()
    assert body.get("app") == "BabyBites"


# ---------------- Auth ----------------
class TestAuth:
    def test_login_admin(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login",
                            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        j = r.json()
        assert "access_token" in j and j["access_token"]
        assert j["user"]["email"] == ADMIN_EMAIL
        assert j["user"]["role"] == "admin"

    def test_login_bad_password(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login",
                            json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_auth(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_register_new_user(self, api_client):
        email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email,
            "password": "password123",
            "baby_name": "TestBaby",
            "baby_age_months": 8,
        })
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["access_token"]
        assert j["user"]["email"] == email
        assert j["user"]["baby_name"] == "TestBaby"
        assert j["user"]["baby_age_months"] == 8

    def test_register_duplicate_email(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL, "password": "whatever123",
            "baby_name": "X", "baby_age_months": 6,
        })
        assert r.status_code == 400

    def test_profile_update(self, api_client, auth_headers):
        r = api_client.patch(f"{BASE_URL}/api/auth/profile",
                             json={"baby_name": "Demo Baby", "baby_age_months": 10},
                             headers=auth_headers)
        assert r.status_code == 200
        j = r.json()
        assert j["baby_name"] == "Demo Baby"
        assert j["baby_age_months"] == 10
        # verify GET reflects update
        me = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers).json()
        assert me["baby_age_months"] == 10


# ---------------- Foods ----------------
class TestFoods:
    def test_list_all_foods(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/foods")
        assert r.status_code == 200
        foods = r.json()
        assert isinstance(foods, list)
        assert len(foods) >= 30, f"Expected ~40 foods, got {len(foods)}"
        # sample schema check
        f = foods[0]
        for key in ["id", "name", "emoji", "category",
                    "nutritional_info", "serving_tips", "is_common_allergen"]:
            assert key in f, f"missing {key}"

    def test_filter_by_query(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/foods", params={"q": "apple"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        assert all("apple" in i["name"].lower() for i in items)

    def test_filter_by_category(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/foods", params={"category": "Fruits"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        assert all(i["category"] == "Fruits" for i in items)

    def test_filter_allergen_true(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/foods", params={"allergen": "true"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        assert all(i["is_common_allergen"] is True for i in items)

    def test_get_food_by_id(self, api_client):
        all_foods = api_client.get(f"{BASE_URL}/api/foods").json()
        fid = all_foods[0]["id"]
        r = api_client.get(f"{BASE_URL}/api/foods/{fid}")
        assert r.status_code == 200
        assert r.json()["id"] == fid

    def test_get_food_404(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/foods/does-not-exist")
        assert r.status_code == 404


# ---------------- Meal Logs & Allergen Tracker ----------------
class TestMealLogsAndAllergens:
    created_log_ids = []

    @pytest.fixture(scope="class")
    def foods(self, api_client):
        allergen_foods = api_client.get(f"{BASE_URL}/api/foods",
                                        params={"allergen": "true"}).json()
        non_allergen_foods = api_client.get(f"{BASE_URL}/api/foods",
                                            params={"allergen": "false"}).json()
        assert len(allergen_foods) > 0 and len(non_allergen_foods) > 0
        return {"allergen": allergen_foods[0], "safe": non_allergen_foods[0]}

    def test_create_meal_log_with_allergen(self, api_client, auth_headers, foods):
        payload = {
            "portion_size": "medium",
            "texture": "mashed",
            "notes": "TEST_log",
            "reaction_type": "mild",
            "food_ids": [foods["allergen"]["id"], foods["safe"]["id"]],
        }
        r = api_client.post(f"{BASE_URL}/api/meal-logs", json=payload,
                            headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["id"] and j["portion_size"] == "medium"
        assert len(j["foods"]) == 2
        TestMealLogsAndAllergens.created_log_ids.append(j["id"])

    def test_meal_log_auto_creates_allergen_tracker(self, api_client, auth_headers, foods):
        r = api_client.get(f"{BASE_URL}/api/allergen-tracker", headers=auth_headers)
        assert r.status_code == 200
        items = r.json()
        ids = [i["food_id"] for i in items]
        assert foods["allergen"]["id"] in ids, "Allergen tracker did not auto-add allergen food"

    def test_list_meal_logs(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/meal-logs", headers=auth_headers)
        assert r.status_code == 200
        logs = r.json()
        assert isinstance(logs, list) and len(logs) >= 1
        # sorted desc by timestamp
        ts_list = [l["timestamp"] for l in logs]
        assert ts_list == sorted(ts_list, reverse=True)
        # foods hydrated
        assert "foods" in logs[0]

    def test_list_meal_logs_date_filter(self, api_client, auth_headers):
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        r = api_client.get(f"{BASE_URL}/api/meal-logs",
                           params={"date": today}, headers=auth_headers)
        assert r.status_code == 200
        for l in r.json():
            assert l["timestamp"].startswith(today)

    def test_stats_summary(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/meal-logs/stats/summary",
                           headers=auth_headers)
        assert r.status_code == 200
        j = r.json()
        for k in ["total_meals", "today_meals", "allergens_tracked"]:
            assert k in j
        assert j["total_meals"] >= 1
        assert j["allergens_tracked"] >= 1

    def test_update_allergen_severity(self, api_client, auth_headers):
        items = api_client.get(f"{BASE_URL}/api/allergen-tracker",
                               headers=auth_headers).json()
        assert len(items) >= 1
        tid = items[0]["id"]
        r = api_client.patch(f"{BASE_URL}/api/allergen-tracker/{tid}",
                             json={"reaction_severity": "moderate"},
                             headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["reaction_severity"] == "moderate"
        # verify persistence
        items2 = api_client.get(f"{BASE_URL}/api/allergen-tracker",
                                headers=auth_headers).json()
        match = [i for i in items2 if i["id"] == tid][0]
        assert match["reaction_severity"] == "moderate"

    def test_delete_meal_log(self, api_client, auth_headers):
        # create ephemeral log
        foods = api_client.get(f"{BASE_URL}/api/foods").json()
        payload = {"portion_size": "small", "texture": "puree",
                   "notes": "TEST_delete", "reaction_type": "none",
                   "food_ids": [foods[0]["id"]]}
        r = api_client.post(f"{BASE_URL}/api/meal-logs", json=payload,
                            headers=auth_headers)
        lid = r.json()["id"]
        d = api_client.delete(f"{BASE_URL}/api/meal-logs/{lid}",
                              headers=auth_headers)
        assert d.status_code == 200
        # not in list anymore
        logs = api_client.get(f"{BASE_URL}/api/meal-logs",
                              headers=auth_headers).json()
        assert lid not in [l["id"] for l in logs]

    def test_meal_logs_requires_auth(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/meal-logs")
        assert r.status_code == 401


# ---------------- Meal Plans & Shopping List ----------------
class TestMealPlansAndShopping:
    @pytest.fixture(scope="class")
    def food_ids(self, api_client):
        foods = api_client.get(f"{BASE_URL}/api/foods").json()
        return [foods[0]["id"], foods[1]["id"]]

    @pytest.fixture(scope="class")
    def tomorrow(self):
        return (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d")

    def test_create_meal_plan(self, api_client, auth_headers, food_ids, tomorrow):
        r = api_client.post(f"{BASE_URL}/api/meal-plans", json={
            "scheduled_date": tomorrow,
            "meal_type": "lunch",
            "notes": "TEST_plan",
            "food_ids": food_ids,
        }, headers=auth_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["meal_type"] == "lunch" and j["scheduled_date"] == tomorrow
        assert len(j["foods"]) == 2
        TestMealPlansAndShopping.plan_id = j["id"]

    def test_list_meal_plans(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/meal-plans", headers=auth_headers)
        assert r.status_code == 200
        ids = [p["id"] for p in r.json()]
        assert TestMealPlansAndShopping.plan_id in ids

    def test_shopping_list_aggregates(self, api_client, auth_headers, food_ids):
        r = api_client.get(f"{BASE_URL}/api/shopping-list", headers=auth_headers)
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        fids = [i["food"]["id"] for i in items]
        # our created plan's foods should appear
        for fid in food_ids:
            assert fid in fids
        for it in items:
            assert it["count"] >= 1
            assert isinstance(it["plan_ids"], list) and len(it["plan_ids"]) >= 1

    def test_convert_plan_to_log(self, api_client, auth_headers, food_ids, tomorrow):
        # create a fresh plan to convert
        r = api_client.post(f"{BASE_URL}/api/meal-plans", json={
            "scheduled_date": tomorrow,
            "meal_type": "dinner",
            "notes": "TEST_convert",
            "food_ids": food_ids,
        }, headers=auth_headers)
        pid = r.json()["id"]
        c = api_client.post(f"{BASE_URL}/api/meal-plans/{pid}/convert",
                            headers=auth_headers)
        assert c.status_code == 200
        log = c.json()
        assert log["id"] and log["food_ids"] == food_ids
        # plan must be deleted
        plans = api_client.get(f"{BASE_URL}/api/meal-plans",
                               headers=auth_headers).json()
        assert pid not in [p["id"] for p in plans]

    def test_delete_meal_plan(self, api_client, auth_headers):
        d = api_client.delete(
            f"{BASE_URL}/api/meal-plans/{TestMealPlansAndShopping.plan_id}",
            headers=auth_headers)
        assert d.status_code == 200
        plans = api_client.get(f"{BASE_URL}/api/meal-plans",
                               headers=auth_headers).json()
        assert TestMealPlansAndShopping.plan_id not in [p["id"] for p in plans]
