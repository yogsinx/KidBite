export const MEAL_SLOTS = [
  { key: 'early_morning', label: 'Early Morning', time: '07:00', emoji: '🌅' },
  { key: 'breakfast',     label: 'Breakfast',     time: '09:00', emoji: '🥣' },
  { key: 'lunch',         label: 'Lunch',         time: '12:30', emoji: '🍽️' },
  { key: 'evening_snack', label: 'Evening Snack', time: '16:00', emoji: '🍎' },
  { key: 'dinner',        label: 'Dinner',        time: '19:00', emoji: '🌙' },
] as const;

export type MealSlotKey = typeof MEAL_SLOTS[number]['key'];

export function getNextSlot(now = new Date()) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  for (const s of MEAL_SLOTS) {
    const [h, m] = s.time.split(':').map(Number);
    const t = h * 60 + m;
    if (t >= minutes - 30 && t <= minutes + 60) {
      return { ...s, minutesUntil: t - minutes };
    }
  }
  return null;
}
