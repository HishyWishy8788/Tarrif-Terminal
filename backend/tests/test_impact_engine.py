import pytest

from impact_engine import compute_impact
from store import store


def profile(**changes):
    return store.profile.model_copy(update=changes)


def test_groceries_scale_with_dependents():
    impact = compute_impact("FOOD_GROCERIES", profile(dependents=2))
    # (525 + 2 * 263) = 1051 a month, at 3.6% and 7.0%
    assert (impact.monthlyCadLow, impact.monthlyCadHigh) == (38, 74)
    alone = compute_impact("FOOD_GROCERIES", profile(dependents=0))
    assert (alone.monthlyCadLow, alone.monthlyCadHigh) == (19, 37)


def test_fuel_scales_with_commute():
    impact = compute_impact("FUEL_COMMUTE", profile(commuteKmPerWeek=185))
    assert (impact.monthlyCadLow, impact.monthlyCadHigh) == (9, 22)
    assert compute_impact("FUEL_COMMUTE", profile(commuteKmPerWeek=0)).monthlyCadHigh == 0


def test_repairs_are_a_one_time_cost():
    impact = compute_impact("TRADE_GOODS_REPAIRS", profile())
    assert (impact.oneTimeCadLow, impact.oneTimeCadHigh) == (120, 270)
    assert impact.monthlyCadHigh is None


def test_utilities_follow_housing_cost():
    impact = compute_impact("RENT_UTILITIES", profile(monthlyHousingCad=2450))
    assert (impact.monthlyCadLow, impact.monthlyCadHigh) == (5, 15)


@pytest.mark.parametrize("category", ["LABOR_INCOME", "UNCLASSIFIED"])
def test_no_dollars_are_invented_without_a_formula(category):
    impact = compute_impact(category, profile())
    assert impact.monthlyCadHigh is None
    assert impact.oneTimeCadHigh is None
