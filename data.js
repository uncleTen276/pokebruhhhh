// Data Definitions

const TYPES = {
    NORMAL: 'normal',
    FIRE: 'fire',
    WATER: 'water',
    GRASS: 'grass'
};

const TYPE_CHART = {
    [TYPES.NORMAL]: { [TYPES.NORMAL]: 1, [TYPES.FIRE]: 1, [TYPES.WATER]: 1, [TYPES.GRASS]: 1 },
    [TYPES.FIRE]:   { [TYPES.NORMAL]: 1, [TYPES.FIRE]: 0.5, [TYPES.WATER]: 0.5, [TYPES.GRASS]: 2 },
    [TYPES.WATER]:  { [TYPES.NORMAL]: 1, [TYPES.FIRE]: 2, [TYPES.WATER]: 0.5, [TYPES.GRASS]: 0.5 },
    [TYPES.GRASS]:  { [TYPES.NORMAL]: 1, [TYPES.FIRE]: 0.5, [TYPES.WATER]: 2, [TYPES.GRASS]: 0.5 }
};

const SKILL_EFFECTS = {
    NONE: 'none',
    POISON: 'poison',
    SLEEP: 'sleep',
    BUFF_DMG: 'buff_dmg'
};

const SKILLS = [
    { name: "Tackle", type: TYPES.NORMAL, power: 40, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Scratch", type: TYPES.NORMAL, power: 40, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Ember", type: TYPES.FIRE, power: 40, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Water Gun", type: TYPES.WATER, power: 40, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Vine Whip", type: TYPES.GRASS, power: 45, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Sleep Powder", type: TYPES.GRASS, power: 0, accuracy: 0.75, effect: SKILL_EFFECTS.SLEEP },
    { name: "Poison Sting", type: TYPES.GRASS, power: 15, accuracy: 1.0, effect: SKILL_EFFECTS.POISON },
    { name: "Growl", type: TYPES.NORMAL, power: 0, accuracy: 1.0, effect: SKILL_EFFECTS.BUFF_DMG }, // Simplification: buff self instead of debuff enemy for now? Or keep simple
    { name: "Flamethrower", type: TYPES.FIRE, power: 90, accuracy: 1.0, effect: SKILL_EFFECTS.NONE },
    { name: "Hydro Pump", type: TYPES.WATER, power: 110, accuracy: 0.8, effect: SKILL_EFFECTS.NONE }
];

const POKEDEX = {
    bulbasaur: {
        name: "Bulbasaur",
        type: TYPES.GRASS,
        maxHp: 45,
        attack: 49,
        defense: 49,
        speed: 45, 
        skills: ["Tackle", "Vine Whip", "Sleep Powder", "Poison Sting"],
        color: "#4CAF50",
        sprite: "bulbasaur.png",
        // keyColor: [255, 0, 255]
    },
    charmander: {
        name: "Charmander",
        type: TYPES.FIRE,
        maxHp: 39,
        attack: 52,
        defense: 43,
        speed: 65,
        skills: ["Scratch", "Ember", "Growl", "Flamethrower"], 
        color: "#F44336",
        sprite: "charmander_sheet.png",
        keyColor: [255, 255, 255], // Force remove White background seen in screenshot
        isSpriteSheet: true,
        frameWidth: 64,
        frameHeight: 64,
        animations: {
            idle: { row: 0, frames: 4 },
            attack: { row: 1, frames: 4 }
        }
    },
    squirtle: {
        name: "Squirtle",
        type: TYPES.WATER,
        maxHp: 44,
        attack: 48,
        defense: 65,
        speed: 43,
        skills: ["Tackle", "Water Gun", "growl", "Hydro Pump"], // Placeholder
        color: "#2196F3",
        sprite: "squirtle.png",
        keyColor: [255, 0, 255]
    },
    pidgey: {
        name: "Pidgey",
        type: TYPES.NORMAL,
        maxHp: 40,
        attack: 45,
        defense: 40,
        speed: 56,
        skills: ["Tackle", "Scratch", "Growl", "Tackle"],
        color: "#A1887F",
        sprite: "pidgey.png",
        keyColor: [255, 0, 255]
    }
};

class Pokemon {
    constructor(speciesKey, level = 5) {
        const data = POKEDEX[speciesKey];
        this.species = speciesKey;
        this.name = data.name;
        this.type = data.type;
        this.level = level;
        
        // Simple stat scaling
        this.maxHp = Math.floor(data.maxHp * (level / 2));
        this.hp = this.maxHp;
        this.attack = Math.floor(data.attack * (level / 2));
        this.defense = Math.floor(data.defense * (level / 2));
        this.speed = Math.floor(data.speed * (level / 2));
        this.color = data.color;
        this.sprite = data.sprite;
        this.isSpriteSheet = data.isSpriteSheet || false;
        this.animations = data.animations || null;
        this.frameWidth = data.frameWidth || 64;
        this.frameHeight = data.frameHeight || 64;

        this.skills = data.skills.map(skillName => SKILLS.find(s => s.name.toLowerCase() === skillName.toLowerCase())).filter(s => s);
        
        this.status = null; // 'poison', 'sleep'
        this.statusDuration = 0;
        this.buffs = {
            attack: 1.0
        };
    }

    takeDamage(amount) {
        this.hp = Math.max(0, this.hp - amount);
    }

    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    isFainted() {
        return this.hp <= 0;
    }
}
