// Everything you are likely to edit lives here: poses, feelings and areas.

/** Folder the pose pictures are served from. */
export const PHOTO_BASE = "/poses/";

export type AreaId = "neck" | "shoulders" | "chest" | "back" | "core" | "hips" | "thighs" | "hamstrings" | "calves";
export type SoreId = "knee" | "wrist" | "neck" | "back";
export type FeelingId = "tight" | "stiff" | "tired" | "restless" | "good";

export interface Pose {
  id: string;
  name: string;
  sanskrit: string;
  /** "active" poses are held briefly; "rest" poses can absorb extra time. */
  kind: "active" | "rest";
  /** Usual hold in seconds, and the longest hold a session will ask for. */
  hold: number;
  max: number;
  /** True when the pose is done once on each side. */
  sides: boolean;
  helps: AreaId[];
  /** Sore parts this pose puts weight or strain on. */
  loads: SoreId[];
  /** One calm sentence for the voice guide. */
  cue: string;
  steps: string[];
  care: string;
}

export interface Feeling {
  id: FeelingId;
  label: string;
  title: string;
  reason: string;
  /** Pose shown behind the minutes. Falls back to the first pose if swapped out. */
  cover: string;
  /** In practice order. Lower priority numbers survive in short sessions. */
  recipe: [poseId: string, priority: number][];
}

export const AREAS: { id: AreaId; label: string }[] = [
  { id: "neck", label: "Neck" },
  { id: "shoulders", label: "Shoulders" },
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "core", label: "Core" },
  { id: "hips", label: "Hips" },
  { id: "thighs", label: "Thighs" },
  { id: "hamstrings", label: "Hamstrings" },
  { id: "calves", label: "Calves" },
];

export const SORE: { id: SoreId; label: string }[] = [
  { id: "knee", label: "Knee" },
  { id: "wrist", label: "Wrist" },
  { id: "neck", label: "Neck" },
  { id: "back", label: "Lower back" },
];

export const MINUTES = [5, 10, 15, 20, 30];

export const POSES: Pose[] = [
  {
    id: "mountain", name: "Mountain", sanskrit: "Tadasana", kind: "active", hold: 45, max: 90, sides: false,
    helps: ["core", "calves", "shoulders"], loads: [],
    cue: "Stand tall, feet under your hips. Breathe in, sweep your arms up, and let your shoulders stay low.",
    steps: ["Stand with your feet hip-width apart.", "Spread your toes and press evenly through both feet.", "Lengthen up through the top of your head.", "Sweep your arms up as you breathe in and lower them as you breathe out."],
    care: "Feeling dizzy? Stand next to a wall or sit down.",
  },
  {
    id: "cat-cow", name: "Cat and cow", sanskrit: "Marjaryasana, Bitilasana", kind: "active", hold: 60, max: 120, sides: false,
    helps: ["back", "neck", "core"], loads: ["wrist", "knee"],
    cue: "On hands and knees, arch as you breathe in and round as you breathe out.",
    steps: ["Come onto your hands and knees, wrists under shoulders.", "Breathe in, lift your chest and tailbone.", "Breathe out, round your back and let your head hang.", "Keep moving with your breath."],
    care: "Fold a blanket under your knees. Move only as far as feels easy.",
  },
  {
    id: "child", name: "Child's pose", sanskrit: "Balasana", kind: "rest", hold: 60, max: 180, sides: false,
    helps: ["back", "hips", "shoulders"], loads: ["knee"],
    cue: "Sit back on your heels, fold forward, and rest your forehead down.",
    steps: ["Kneel with your big toes touching.", "Sit back towards your heels and fold forward.", "Rest your forehead on the mat and breathe into your back."],
    care: "Put a cushion between your hips and heels if your knees feel squeezed.",
  },
  {
    id: "downward-dog", name: "Downward dog", sanskrit: "Adho Mukha Svanasana", kind: "active", hold: 45, max: 90, sides: false,
    helps: ["hamstrings", "calves", "shoulders", "back"], loads: ["wrist"],
    cue: "Press the floor away and lift your hips up and back.",
    steps: ["Start on your hands and knees and tuck your toes.", "Lift your hips up and back.", "Keep your knees soft and your back long.", "Let your head hang between your arms."],
    care: "Bend your knees as much as you like. Rest early if your pressure or eyes are a concern.",
  },
  {
    id: "low-lunge", name: "Low lunge", sanskrit: "Anjaneyasana", kind: "active", hold: 60, max: 120, sides: true,
    helps: ["hips", "thighs", "chest"], loads: ["knee"],
    cue: "Step one foot forward, lower the back knee, and let your hips sink.",
    steps: ["Step one foot forward between your hands.", "Lower your back knee to the mat.", "Lift your chest and let your hips sink forward.", "Change sides halfway."],
    care: "Keep the front knee above the ankle and pad the back knee.",
  },
  {
    id: "warrior-2", name: "Warrior two", sanskrit: "Virabhadrasana II", kind: "active", hold: 60, max: 120, sides: true,
    helps: ["thighs", "hips", "shoulders", "core"], loads: ["knee"],
    cue: "Feet wide, front knee bent, arms long, and look over your front hand.",
    steps: ["Step your feet wide and turn the front foot out.", "Bend your front knee over the ankle.", "Reach both arms out at shoulder height.", "Look over your front hand. Change sides halfway."],
    care: "Take a shorter stance if the front knee drifts inwards.",
  },
  {
    id: "triangle", name: "Triangle", sanskrit: "Trikonasana", kind: "active", hold: 60, max: 120, sides: true,
    helps: ["hamstrings", "hips", "core", "chest"], loads: ["neck", "back"],
    cue: "Reach forward, lower one hand to your shin, and open your chest.",
    steps: ["Stand with feet wide and legs straight.", "Reach over the front leg, then lower that hand to your shin or a block.", "Lift the other arm and open your chest.", "Change sides halfway."],
    care: "Look down instead of up if your neck is tired.",
  },
  {
    id: "tree", name: "Tree", sanskrit: "Vrksasana", kind: "active", hold: 60, max: 120, sides: true,
    helps: ["core", "hips", "calves"], loads: ["knee"],
    cue: "Stand on one leg, place the other foot on your calf or thigh, and look at one still point.",
    steps: ["Shift your weight onto one foot.", "Place the other foot on your calf or inner thigh.", "Bring your hands together and look at one still point.", "Change sides halfway."],
    care: "Never press the foot against the knee. Keep a wall within reach.",
  },
  {
    id: "cobra", name: "Cobra", sanskrit: "Bhujangasana", kind: "active", hold: 30, max: 60, sides: false,
    helps: ["chest", "back", "core"], loads: ["wrist", "neck", "back"],
    cue: "Lie on your front, hands under your shoulders, and peel your chest up.",
    steps: ["Lie on your front with your hands under your shoulders.", "Press the tops of your feet into the mat.", "Lift your chest, keeping your elbows bent and close."],
    care: "Stay low. Skip this one during pregnancy.",
  },
  {
    id: "bridge", name: "Bridge", sanskrit: "Setu Bandha Sarvangasana", kind: "active", hold: 45, max: 90, sides: false,
    helps: ["hips", "chest", "thighs", "core"], loads: ["neck"],
    cue: "On your back, feet close to your hips, press down and lift.",
    steps: ["Lie on your back with your knees bent.", "Place your feet hip-width apart, close to your hips.", "Press through your feet and lift your hips.", "Lower slowly, one part of your back at a time."],
    care: "Keep looking straight up. Do not turn your head while your hips are lifted.",
  },
  {
    id: "seated-fold", name: "Seated forward fold", sanskrit: "Paschimottanasana", kind: "active", hold: 60, max: 180, sides: false,
    helps: ["hamstrings", "back", "calves"], loads: ["back"],
    cue: "Sit with your legs long and fold forward from your hips.",
    steps: ["Sit with your legs out in front of you.", "Lengthen your back as you breathe in.", "Fold forward from your hips as you breathe out.", "Hold your shins, ankles or feet."],
    care: "Sit on a cushion and bend your knees if your back rounds early.",
  },
  {
    id: "pigeon", name: "Pigeon", sanskrit: "Eka Pada Rajakapotasana", kind: "active", hold: 90, max: 180, sides: true,
    helps: ["hips", "thighs", "back"], loads: ["knee"],
    cue: "Bring one shin forward, slide the other leg back, and settle.",
    steps: ["From hands and knees, bring one shin forward.", "Slide the other leg straight back.", "Keep your hips level, then stay tall or fold forward.", "Change sides halfway."],
    care: "Put a cushion under the front hip. Stop if you feel anything in the knee.",
  },
  {
    id: "twist", name: "Lying twist", sanskrit: "Supta Matsyendrasana", kind: "active", hold: 60, max: 180, sides: true,
    helps: ["back", "chest", "hips", "neck"], loads: ["back"],
    cue: "On your back, let one knee fall across your body and open your arms.",
    steps: ["Lie on your back and draw one knee in.", "Guide it across your body to the other side.", "Stretch your arms out and let both shoulders get heavy.", "Change sides halfway."],
    care: "Rest the knee on a cushion if it does not reach the floor.",
  },
  {
    id: "legs-up", name: "Legs up the wall", sanskrit: "Viparita Karani", kind: "rest", hold: 90, max: 600, sides: false,
    helps: ["calves", "hamstrings", "neck"], loads: [],
    cue: "Lie back with your legs resting up the wall, and let the floor hold you.",
    steps: ["Sit sideways against a wall.", "Swing your legs up as you lie back.", "Rest your arms by your sides and soften your feet."],
    care: "Come down slowly. Ask your doctor first if you have glaucoma or untreated high blood pressure.",
  },
  {
    id: "savasana", name: "Final rest", sanskrit: "Savasana", kind: "rest", hold: 90, max: 3600, sides: false,
    helps: ["back", "neck"], loads: [],
    cue: "Lie down, let your arms and legs fall open, and do nothing at all.",
    steps: ["Lie on your back with your legs apart.", "Turn your palms up and close your eyes.", "Let your breath go back to normal."],
    care: "Place a rolled blanket under your knees to ease your lower back.",
  },
];

export const FEELINGS: Feeling[] = [
  {
    id: "tight", label: "Tight hips", title: "Open hips", cover: "pigeon",
    reason: "Lunges and long holds for the front and outside of your hips.",
    recipe: [["child", 4], ["cat-cow", 5], ["downward-dog", 7], ["low-lunge", 1], ["warrior-2", 6], ["triangle", 8], ["pigeon", 2], ["bridge", 9], ["twist", 3], ["legs-up", 10], ["savasana", 0]],
  },
  {
    id: "stiff", label: "Stiff back", title: "Loosen your back", cover: "cat-cow",
    reason: "Slow rounding, arching and twisting to get your spine moving.",
    recipe: [["mountain", 9], ["cat-cow", 1], ["child", 2], ["downward-dog", 5], ["low-lunge", 8], ["cobra", 4], ["seated-fold", 7], ["bridge", 6], ["twist", 3], ["legs-up", 10], ["savasana", 0]],
  },
  {
    id: "tired", label: "Tired", title: "Rest and recover", cover: "child",
    reason: "Mostly lying down. Nothing here asks you to hold yourself up for long.",
    recipe: [["child", 1], ["cat-cow", 4], ["seated-fold", 6], ["bridge", 7], ["pigeon", 8], ["twist", 3], ["legs-up", 2], ["savasana", 0]],
  },
  {
    id: "restless", label: "Restless", title: "Settle down", cover: "tree",
    reason: "Standing work to use the energy up, then a long, quiet ending.",
    recipe: [["mountain", 7], ["downward-dog", 4], ["warrior-2", 1], ["triangle", 6], ["tree", 2], ["low-lunge", 8], ["pigeon", 9], ["seated-fold", 3], ["twist", 10], ["legs-up", 5], ["savasana", 0]],
  },
  {
    id: "good", label: "Good", title: "Full-body flow", cover: "warrior-2",
    reason: "A bit of everything: strength, balance and a stretch to finish.",
    recipe: [["mountain", 8], ["cat-cow", 7], ["downward-dog", 1], ["low-lunge", 5], ["warrior-2", 2], ["triangle", 3], ["tree", 6], ["cobra", 9], ["bridge", 4], ["pigeon", 11], ["twist", 10], ["savasana", 0]],
  },
];

export const BREATHS = [
  { id: "even", label: "Even", note: "In for 5, out for 5", steps: [["Breathe in", 5], ["Breathe out", 5]] },
  { id: "box", label: "Box", note: "Four equal counts of 4", steps: [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]] },
  { id: "long", label: "Long exhale", note: "In for 4, out for 7", steps: [["Breathe in", 4], ["Breathe out", 7]] },
] as { id: string; label: string; note: string; steps: [string, number][] }[];

export function getPose(id: string): Pose {
  return POSES.find((p) => p.id === id) ?? POSES[0];
}

export function getFeeling(id: string): Feeling {
  return FEELINGS.find((f) => f.id === id) ?? FEELINGS[4];
}

export function areaLabel(id: string): string {
  return AREAS.find((a) => a.id === id)?.label ?? id;
}

export function posePhoto(id: string, cutout = false): string {
  return PHOTO_BASE + id + (cutout ? "-cut" : "") + ".webp";
}
