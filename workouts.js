/* Iron Sharpens – workout library and recommender ("script light").
   Built from the Physical Activity Guidelines for Americans (CDC/HHS, 2nd ed.)
   and ACSM resistance-training guidance:
   - Adults: 150–300 min/week moderate cardio (or 75–150 vigorous) + strength 2+ days/week.
   - 65+: same cardio and strength, plus balance work.
   - Strength: 8–10 multi-joint exercises, 2–3 sets of 8–12 reps, ~48 h between sessions.
   This is general fitness guidance, not medical advice. */

const AGE_GROUPS = [
  { id: 'young', label: 'Under 40', test: a => a < 40 },
  { id: 'mid', label: '40–64', test: a => a >= 40 && a < 65 },
  { id: 'senior', label: '65+', test: a => a >= 65 },
];

const GOALS = [
  { id: 'lose', label: 'Lose weight' },
  { id: 'strength', label: 'Build strength' },
  { id: 'heart', label: 'Heart health & endurance' },
  { id: 'mobility', label: 'Flexibility & balance' },
  { id: 'general', label: 'General fitness' },
];

const TYPES = { cardio: 'Cardio', strength: 'Strength', weightloss: 'Fat burn', flex: 'Mobility / balance' };

// ages: which age groups it suits (fit 2 = ideal, 1 = OK with care, missing = not recommended)
const WORKOUTS = [
  { id: 'walk', name: 'Brisk walk', type: 'cardio', min: 30, ages: { young: 1, mid: 2, senior: 2 }, goals: ['heart', 'lose', 'general'],
    desc: '30 min at a pace where you can talk but not sing.' },
  { id: 'jog', name: 'Easy jog / run', type: 'cardio', min: 25, ages: { young: 2, mid: 1 }, goals: ['heart', 'lose'],
    desc: '5 min warm-up walk, 20 min steady jog. Vigorous: counts double toward weekly minutes.' },
  { id: 'bike', name: 'Bike ride', type: 'cardio', min: 30, ages: { young: 2, mid: 2, senior: 1 }, goals: ['heart', 'lose', 'general'],
    desc: '30 min road or stationary bike at a steady effort. Easy on knees.' },
  { id: 'swim', name: 'Swim or water aerobics', type: 'cardio', min: 30, ages: { young: 2, mid: 2, senior: 2 }, goals: ['heart', 'mobility', 'general'],
    desc: '30 min laps or water class. Low impact, full body.' },
  { id: 'hike', name: 'Hill or trail hike', type: 'cardio', min: 45, ages: { young: 2, mid: 2, senior: 1 }, goals: ['heart', 'lose', 'general'],
    desc: '45 min on hills or trails. Use poles if knees complain.' },
  { id: 'row', name: 'Rowing machine', type: 'cardio', min: 20, ages: { young: 2, mid: 2, senior: 1 }, goals: ['heart', 'lose', 'strength'],
    desc: '20 min: legs, back and lungs together. Push with legs first.' },
  { id: 'hiit', name: 'HIIT intervals', type: 'weightloss', min: 20, ages: { young: 2, mid: 1 }, goals: ['lose', 'heart'],
    desc: '5 min warm-up, then 8 rounds of 30 s hard / 90 s easy (bike, run or rower).' },
  { id: 'circuit', name: 'Bodyweight circuit', type: 'weightloss', min: 25, ages: { young: 2, mid: 2, senior: 1 }, goals: ['lose', 'strength', 'general'],
    desc: '3–4 rounds: 10 squats, 10 push-ups (incline ok), 10 lunges, 20 s plank, 10 jumping jacks or step-ups.' },
  { id: 'jumprope', name: 'Jump rope intervals', type: 'weightloss', min: 15, ages: { young: 2 }, goals: ['lose', 'heart'],
    desc: '10 rounds of 1 min jumping, 30 s rest.' },
  { id: 'stairs', name: 'Stair climbing', type: 'weightloss', min: 20, ages: { young: 2, mid: 2 }, goals: ['lose', 'heart', 'strength'],
    desc: '20 min of stairs or step-ups. Walk down to recover.' },
  { id: 'fullbody', name: 'Full-body strength', type: 'strength', min: 40, ages: { young: 2, mid: 2, senior: 2 }, goals: ['strength', 'lose', 'general'],
    desc: '8 moves, 2–3 sets of 8–12: squat, push-up/press, row, hinge (deadlift/hip bridge), lunge, overhead press, pulldown, plank.' },
  { id: 'upper', name: 'Upper-body strength', type: 'strength', min: 35, ages: { young: 2, mid: 2, senior: 1 }, goals: ['strength', 'general'],
    desc: 'Push-up or bench, rows, overhead press, curls, triceps dips: 3 sets of 8–12.' },
  { id: 'lower', name: 'Lower-body strength', type: 'strength', min: 35, ages: { young: 2, mid: 2, senior: 1 }, goals: ['strength', 'lose'],
    desc: 'Squats, lunges, hip bridges or deadlifts, step-ups, calf raises: 3 sets of 8–12.' },
  { id: 'bands', name: 'Resistance band workout', type: 'strength', min: 25, ages: { young: 1, mid: 2, senior: 2 }, goals: ['strength', 'mobility', 'general'],
    desc: 'Band rows, chest press, squats, lateral walks, overhead press: 2–3 sets of 12.' },
  { id: 'chairstr', name: 'Chair & wall strength', type: 'strength', min: 20, ages: { mid: 1, senior: 2 }, goals: ['strength', 'mobility', 'general'],
    desc: 'Sit-to-stands, wall push-ups, seated rows with band, heel raises holding a chair: 2 sets of 10.' },
  { id: 'farmwork', name: 'Work-day strength (carry/lift)', type: 'strength', min: 30, ages: { young: 2, mid: 2 }, goals: ['strength', 'general'],
    desc: 'Heavy carries, lifting, shoveling or chores done with intent: counts if muscles are worked hard.' },
  { id: 'core', name: 'Core & back', type: 'strength', min: 15, ages: { young: 2, mid: 2, senior: 1 }, goals: ['strength', 'mobility', 'general'],
    desc: 'Plank, side plank, bird-dog, dead bug, glute bridge: 3 rounds of 30 s each.' },
  { id: 'yoga', name: 'Stretch / yoga', type: 'flex', min: 20, ages: { young: 2, mid: 2, senior: 2 }, goals: ['mobility', 'general'],
    desc: '20 min of hip, hamstring, shoulder and back stretches. Hold each 30 s.' },
  { id: 'balance', name: 'Balance training', type: 'flex', min: 15, ages: { mid: 2, senior: 2 }, goals: ['mobility', 'general'],
    desc: 'Single-leg stands, heel-to-toe walk, side leg raises, standing from a chair without hands.' },
  { id: 'taichi', name: 'Tai chi', type: 'flex', min: 25, ages: { mid: 2, senior: 2 }, goals: ['mobility', 'heart', 'general'],
    desc: 'Slow, flowing movements. Proven to improve balance and reduce falls.' },
  { id: 'mobility', name: 'Mobility flow', type: 'flex', min: 15, ages: { young: 2, mid: 2, senior: 1 }, goals: ['mobility', 'strength'],
    desc: 'Hip circles, cat-cow, deep squat hold, thoracic rotations, shoulder pass-throughs.' },
];

function ageGroup(age) {
  const g = AGE_GROUPS.find(g => g.test(Number(age) || 40));
  return g ? g.id : 'mid';
}

function guidelineNote(age) {
  const g = ageGroup(age);
  const base = 'Aim for 150 min/week of moderate cardio (or 75 vigorous) plus strength work 2+ days a week.';
  return g === 'senior' ? base + ' At 65+, add balance work too.' : base;
}

/* Recommend 5 workouts for age + goals.
   Score = goal matches x2 + age fit; never suggest something not suited to the age group.
   Then guarantee a mix: at least 1 strength and 1 cardio/fat-burn; 65+ gets a balance option. */
function recommendWorkouts(age, goals) {
  const g = ageGroup(age);
  goals = goals && goals.length ? goals : ['general'];
  const scored = WORKOUTS.filter(w => w.ages[g])
    .map(w => ({ w, s: w.goals.filter(x => goals.includes(x)).length * 2 + w.ages[g] }))
    .sort((a, b) => b.s - a.s)
    .map(x => x.w);
  const pick = [];
  const add = w => { if (w && !pick.includes(w) && pick.length < 5) pick.push(w); };
  add(scored.find(w => w.type === 'strength'));
  add(scored.find(w => w.type === 'cardio' || w.type === 'weightloss'));
  if (g === 'senior' || goals.includes('mobility')) add(scored.find(w => w.type === 'flex'));
  // fill the rest, max 2 of any one type for variety
  for (const w of scored) {
    if (pick.length >= 5) break;
    if (pick.filter(p => p.type === w.type).length < 2) add(w);
  }
  for (const w of scored) add(w);
  return pick;
}
