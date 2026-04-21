"""Iteration 3: WHO nutrition targets + Pediatrician override mode + iron tracking."""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://allergen-safety-lab.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@kidbite.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ----- Foods: iron_mg -----
class TestFoodsIron:
    def test_foods_have_iron_mg(self):
        r = requests.get(f"{BASE_URL}/api/foods", timeout=30)
        assert r.status_code == 200
        foods = r.json()
        assert len(foods) >= 20, f"expected many seeded foods, got {len(foods)}"
        with_iron = [f for f in foods if f.get("nutritional_info", {}).get("iron_mg") is not None]
        assert len(with_iron) >= 3, f"expected >=3 foods with iron_mg, got {len(with_iron)}"

    def test_specific_iron_values(self):
        r = requests.get(f"{BASE_URL}/api/foods", timeout=30)
        foods = {f["id"]: f for f in r.json()}
        # Spot-check known values mentioned in the PR
        expected = {
            "food-spinach": 2.7,
            "food-beef": 2.6,
            "food-tofu": 5.4,
            "food-sesame": 14.6,
            "food-baby-rice": 6.5,
        }
        for fid, val in expected.items():
            if fid in foods:
                got = foods[fid].get("nutritional_info", {}).get("iron_mg")
                assert got is not None, f"{fid} missing iron_mg"
                assert abs(float(got) - val) < 0.5, f"{fid} iron_mg={got}, expected~{val}"


# ----- WHO targets by age bracket -----
def _set_age(headers, age):
    r = requests.patch(
        f"{BASE_URL}/api/auth/profile",
        headers=headers,
        json={"baby_age_months": age, "nutrition_mode": "who", "nutrition_targets": {}},
        timeout=30,
    )
    assert r.status_code == 200, r.text


class TestWHOBrackets:
    @pytest.mark.parametrize("age,exp_cal,exp_iron", [
        (7, 600, 11),
        (10, 750, 11),
        (14, 1000, 7),
        (30, 1200, 7),
    ])
    def test_who_bracket(self, admin_headers, age, exp_cal, exp_iron):
        _set_age(admin_headers, age)
        r = requests.get(f"{BASE_URL}/api/stats/today-nutrition", headers=admin_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "iron_mg" in data and "targets" in data and "mode" in data
        assert data["mode"] == "who"
        assert data["targets"]["calories"] == exp_cal, data["targets"]
        assert data["targets"]["iron_mg"] == exp_iron, data["targets"]

    def test_admin_14m_expected_targets(self, admin_headers):
        _set_age(admin_headers, 14)
        r = requests.get(f"{BASE_URL}/api/stats/today-nutrition", headers=admin_headers, timeout=30)
        t = r.json()["targets"]
        assert t["iron_mg"] == 7
        assert t["calories"] == 1000
        assert t["protein_g"] == 16


# ----- Pediatrician mode -----
class TestPediatricianMode:
    def test_set_pediatrician_override(self, admin_headers):
        # Force age to 14 so WHO iron default=7 differs from override 11
        _set_age(admin_headers, 14)
        r = requests.patch(
            f"{BASE_URL}/api/auth/profile",
            headers=admin_headers,
            json={
                "nutrition_mode": "pediatrician",
                "nutrition_targets": {"calories": 900, "protein_g": 14, "iron_mg": 11},
            },
            timeout=30,
        )
        assert r.status_code == 200, r.text

        # Verify persisted via /auth/me
        me = requests.get(f"{BASE_URL}/api/auth/me", headers=admin_headers, timeout=30).json()
        assert me["nutrition_mode"] == "pediatrician"
        assert me["nutrition_targets"]["calories"] == 900
        assert me["nutrition_targets"]["protein_g"] == 14
        assert me["nutrition_targets"]["iron_mg"] == 11

        # today-nutrition applies overrides
        n = requests.get(f"{BASE_URL}/api/stats/today-nutrition", headers=admin_headers, timeout=30).json()
        assert n["mode"] == "pediatrician"
        assert n["targets"]["calories"] == 900
        assert n["targets"]["protein_g"] == 14
        assert n["targets"]["iron_mg"] == 11
        # carbs/fat fall back to WHO defaults for 14m (130, 40)
        assert n["targets"]["carbs_g"] == 130
        assert n["targets"]["fat_g"] == 40

    def test_revert_to_who_keeps_overrides_doc(self, admin_headers):
        # Set mode back to who; even though nutrition_targets doc remains, targets should revert
        r = requests.patch(
            f"{BASE_URL}/api/auth/profile",
            headers=admin_headers,
            json={"nutrition_mode": "who", "baby_age_months": 14},
            timeout=30,
        )
        assert r.status_code == 200, r.text

        n = requests.get(f"{BASE_URL}/api/stats/today-nutrition", headers=admin_headers, timeout=30).json()
        assert n["mode"] == "who"
        # WHO defaults for 14m
        assert n["targets"]["calories"] == 1000
        assert n["targets"]["protein_g"] == 16
        assert n["targets"]["iron_mg"] == 7


# ----- today-nutrition shape -----
class TestTodayNutritionShape:
    def test_shape_has_iron_fields(self, admin_headers):
        _set_age(admin_headers, 14)
        r = requests.get(f"{BASE_URL}/api/stats/today-nutrition", headers=admin_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        for k in ("calories", "protein_g", "carbs_g", "fat_g", "iron_mg", "targets", "mode", "slots_completed", "meals_logged"):
            assert k in data, f"missing {k}"
        for k in ("calories", "protein_g", "carbs_g", "fat_g", "iron_mg"):
            assert k in data["targets"], f"targets missing {k}"
