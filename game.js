class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.engine = new Engine();
        this.world = new World(2000, 2000); // 2000x2000 map
        
        // Initial Pokemon: Charmander
        this.playerPokemon = new Pokemon('charmander', 5);
        this.myPokemons = [this.playerPokemon];
        
        this.battle = new Battle(this.playerPokemon, this.onBattleEnd.bind(this));
        this.state = 'roaming'; // 'roaming', 'battle'
    }

    init() {
        this.engine.start(this.update.bind(this), this.render.bind(this));
        console.log("Game Initialized");
    }

    update(dt) {
        if (this.state === 'roaming') {
            this.world.update(dt, this.engine, this.startBattle.bind(this));
        }
        // Battle updates handle their own state via async/events mostly, but if we needed frame-updates for animations, pass here.
    }

    render() {
        if (this.state === 'roaming') {
            this.world.render(this.ctx);
        }
        // Battle is rendered via DOM, so no need to draw on canvas unless we want background effects
    }

    startBattle(terrainType = 'normal') {
        this.state = 'battle';
        this.engine.keys = {}; // Clear keys to stop movement
        
        let possiblePokemon = [];
        
        if (terrainType === 'water') {
            possiblePokemon = ['squirtle']; // Only water types
        } else {
            // Grass or Normal
            possiblePokemon = ['bulbasaur', 'charmander', 'pidgey'];
        }

        const randomKey = possiblePokemon[Math.floor(Math.random() * possiblePokemon.length)];
        const wildPokemon = new Pokemon(randomKey, Math.floor(Math.random() * 5) + 2); // Lv 2-6
        
        // Use current active pokemon
        this.battle.playerPokemon = this.myPokemons[0];
        
        this.battle.start(wildPokemon);
    }

    onBattleEnd(won, caughtPokemon) {
        this.state = 'roaming';
        console.log("Battle Ended. Won?", won);
        if (caughtPokemon) {
            console.log("Caught:", caughtPokemon);
            this.myPokemons.push(caughtPokemon);
            alert(`You caught a ${caughtPokemon.name}!`);
        } else if (!won) {
             // Lost? Heal for now to keep playing
             alert("You were defeated! Scuttling to safety... (HP Restored)");
             this.myPokemons[0].heal(1000);
        }
        
        // Resume engine loop is automatic, just state change
        // Give brief immunity to avoid instant re-encounter?
        this.world.steps = 0; 
    }
}

// Start Game
const game = new Game();
game.init();
