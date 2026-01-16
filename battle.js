class Battle {
    constructor(playerPokemon, onEnd) {
        this.playerPokemon = playerPokemon;
        this.opponentPokemon = null;
        this.onEnd = onEnd; // Callback when battle ends
        this.turn = 'player'; // 'player' or 'enemy'
        this.isOver = false;
        
        this.playerSprite = null;
        this.oppSprite = null;
        
        // Animation State
        this.animState = {
            player: { action: 'idle', frame: 0, timer: 0 },
            opponent: { action: 'idle', frame: 0, timer: 0 }
        };
        this.animLoopId = null;

        // UI Elements
        this.ui = {
            container: document.getElementById('battle-ui'),
            oppName: document.getElementById('opp-name'),
            oppHpBar: document.getElementById('opp-hp-bar'),
            oppHpText: document.getElementById('opp-hp-text'),
            oppVisual: document.getElementById('opp-visual'),
            playerName: document.getElementById('player-name'),
            playerHpBar: document.getElementById('player-hp-bar'),
            playerHpText: document.getElementById('player-hp-text'),
            playerVisual: document.getElementById('player-visual'),
            messageBox: document.getElementById('message-box'),
            actions: document.getElementById('actions'),
            skillsMenu: document.getElementById('skills-menu'),
            btnFight: document.getElementById('btn-fight'),
            btnCatch: document.getElementById('btn-catch'),
            btnRun: document.getElementById('btn-run'),
            btnBack: document.getElementById('btn-back')
        };

        this.bindEvents();

        // Load Player Sprite
        if (this.playerPokemon.sprite) {
            this.loadProcessedImage(this.playerPokemon.sprite, (img) => {
                this.playerSprite = img;
                this.updateUI(); // Refresh once loaded
            }, [255, 0, 255]);
        }
    }

    start(opponent) {
        this.opponentPokemon = opponent;
        this.isOver = false;
        this.turn = 'player';
        this.oppSprite = null; // Reset previous opponent sprite
        this.ui.container.classList.remove('hidden');
        
        // Load Opponent Sprite
        if (opponent.sprite) {
            this.loadProcessedImage(opponent.sprite, (img) => {
                this.oppSprite = img;
            }, [255, 0, 255]);
        }

        this.updateUI();
        this.log(`A wild ${opponent.name} appeared!`);
        this.showMainMenu();

        // Start Animation Loop
        if (this.animLoopId) cancelAnimationFrame(this.animLoopId);
        this.lastTime = performance.now();
        this.animLoop();
    }

    animLoop(time) {
        if (this.isOver || this.ui.container.classList.contains('hidden')) return;

        const dt = (time - this.lastTime) / 1000;
        this.lastTime = time;

        this.updateAnimations(dt || 0);
        this.animLoopId = requestAnimationFrame(this.animLoop.bind(this));
    }

    updateAnimations(dt) {
        // Update Player
        this.updateSingleAnimation(this.playerPokemon, 'player', dt);
        // Update Opponent (if we had sheets for them)
        // this.updateSingleAnimation(this.opponentPokemon, 'opponent', dt);
        
        // Render frames if changed?
        // Actually, we need to draw to a canvas in the UI instead of just appending img.
        // But for simplicity, we can swap the 'src' of an img element or draw to a small canvas.
        // Let's assume we replace #player-visual's content with a canvas.
        this.renderSprite('player', this.playerPokemon, this.playerSprite);
        this.renderSprite('opponent', this.opponentPokemon, this.oppSprite);
    }

    updateSingleAnimation(pokemon, side, dt) {
        if (!pokemon.isSpriteSheet) return;

        const state = this.animState[side];
        
        // Only animate if attacking
        if (state.action !== 'attack') {
            state.frame = 0; // Force static frame 0 for idle
            return;
        }

        state.timer += dt;
        
        if (state.timer > 0.1) {
            state.timer = 0;
            state.frame++;
            const anim = pokemon.animations[state.action];
            if (state.frame >= anim.frames) {
                state.frame = 0;
                 // If was attack, go back to idle
                if (state.action === 'attack') {
                    state.action = 'idle';
                }
            }
        }
    }

    renderSprite(side, pokemon, img) {
        const container = side === 'player' ? this.ui.playerVisual : this.ui.oppVisual;
        
        // Use existing canvas or create one
        let canvas = container.querySelector('canvas');
        if (!canvas) {
            container.innerHTML = '';
            canvas = document.createElement('canvas');
            canvas.width = 120;
            canvas.height = 120;
            container.appendChild(canvas);
        }
        
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (img) {
            if (pokemon.isSpriteSheet) {
                const state = this.animState[side];
                const anim = pokemon.animations[state.action];
                
                // Calculate source x, y
                // grid: 64x64. 4 cols.
                // idle: row 0. attack: row 1.
                // In chart: row 0 is y=0. row 1 is y=64 (approx)?
                // Actually sheet is 4x2 grid?
                // Let's assume uniform grid.
                
                const w = img.width / 4; // 4 cols
                const h = img.height / 4; // 4 rows (detected 4 rows in generated sheet)
                
                const sx = state.frame * w;
                const sy = anim.row * h;
                
                ctx.drawImage(img, sx, sy, w, h, 0, 0, canvas.width, canvas.height);
            } else {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            }
        } else {
            // Fallback color
            ctx.fillStyle = pokemon.color;
            ctx.fillRect(0,0, canvas.width, canvas.height);
        }
    }

    loadProcessedImage(src, onLoad, keyColor = null) {
        const img = new Image();
        // img.crossOrigin = "Anonymous"; // Removed to avoid issues on same-origin simple servers
        img.src = src;
        
        img.onload = () => {
             try {
                 const c = document.createElement('canvas');
                 c.width = img.width;
                 c.height = img.height;
                 const ctx = c.getContext('2d');
                 ctx.drawImage(img, 0, 0);

                 const imageData = ctx.getImageData(0, 0, c.width, c.height);
                 const data = imageData.data;
                 
                 let bgR, bgG, bgB;

                 if (keyColor) {
                     [bgR, bgG, bgB] = keyColor;
                 } else {
                     bgR = data[0]; bgG = data[1]; bgB = data[2];
                 }

                 for (let i = 0; i < data.length; i += 4) {
                     const r = data[i];
                     const g = data[i+1];
                     const b = data[i+2];
                     // Strict match for explicit key, loose (but generous) for auto
                     const threshold = keyColor ? 10 : 60;

                     if (Math.abs(r - bgR) < threshold && Math.abs(g - bgG) < threshold && Math.abs(b - bgB) < threshold) {
                          data[i+3] = 0;
                     }
                 }
                 
                 ctx.putImageData(imageData, 0, 0);
                 
                 const finalImg = new Image();
                 finalImg.src = c.toDataURL();
                 finalImg.style.width = '100%'; 
                 finalImg.style.imageRendering = 'pixelated';
                 onLoad(finalImg);
             } catch (e) {
                 console.error("Sprite processing failed for " + src, e);
                 // Fallback to original image
                 img.style.width = '100%';
                 img.style.imageRendering = 'pixelated';
                 onLoad(img);
             }
        };
        
        img.onerror = (e) => {
             console.error("Failed to load sprite image:", src, e);
        };
    }

    bindEvents() {
        this.ui.btnFight.onclick = () => this.showSkills();
        this.ui.btnCatch.onclick = () => this.tryCatch();
        this.ui.btnRun.onclick = () => this.tryRun();
        this.ui.btnBack.onclick = () => this.showMainMenu();
    }

    updateUI() {
        // Update Player UI
        const p = this.playerPokemon;
        this.ui.playerName.innerText = `Lv.${p.level} ${p.name}`;
        this.ui.playerHpText.innerText = `${p.hp}/${p.maxHp}`;
        this.ui.playerHpBar.style.width = `${(p.hp / p.maxHp) * 100}%`;
        
        this.ui.playerVisual.innerHTML = '';
        if (this.playerSprite) {
            this.ui.playerVisual.appendChild(this.playerSprite);
            this.ui.playerVisual.style.backgroundColor = 'transparent';
        } else {
            this.ui.playerVisual.style.backgroundColor = p.color;
        }

        // Update Opponent UI
        const o = this.opponentPokemon;
        this.ui.oppName.innerText = `Lv.${o.level} ${o.name}`;
        this.ui.oppHpText.innerText = `${o.hp}/${o.maxHp}`;
        this.ui.oppHpBar.style.width = `${(o.hp / o.maxHp) * 100}%`;
        
        this.ui.oppVisual.innerHTML = '';
        if (this.oppSprite) {
             this.ui.oppVisual.appendChild(this.oppSprite);
             this.ui.oppVisual.style.backgroundColor = 'transparent';
        } else {
             this.ui.oppVisual.style.backgroundColor = o.color;
        }
    }

    log(msg) {
        this.ui.messageBox.innerText = msg;
    }

    showMainMenu() {
        this.ui.actions.classList.remove('hidden');
        this.ui.skillsMenu.classList.add('hidden');
        this.ui.skillsMenu.innerHTML = ''; // Clear skills
        this.ui.skillsMenu.appendChild(this.ui.btnBack);
    }

    showSkills() {
        this.ui.actions.classList.add('hidden');
        this.ui.skillsMenu.classList.remove('hidden');

        // Generate skill buttons
        this.playerPokemon.skills.forEach(skill => {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.innerText = skill.name;
            btn.onclick = () => this.playerAttack(skill);
            this.ui.skillsMenu.insertBefore(btn, this.ui.btnBack);
        });
    }

    async playerAttack(skill) {
        this.log(`${this.playerPokemon.name} used ${skill.name}!`);
        
        // Trigger Animation
        if (this.playerPokemon.isSpriteSheet) {
            this.animState.player.action = 'attack';
            this.animState.player.frame = 0;
        }

        await this.wait(1000);

        this.applySkill(this.playerPokemon, this.opponentPokemon, skill);
        this.updateUI();

        if (this.opponentPokemon.isFainted()) {
            this.log(`${this.opponentPokemon.name} fainted! You won!`);
            await this.wait(2000);
            this.endBattle(true);
        } else {
            this.endTurn();
        }
    }

    async enemyTurn() {
        if (this.isOver) return;
        
        // Check Status (Sleep)
        if (this.opponentPokemon.status === SKILL_EFFECTS.SLEEP) {
            if (Math.random() < 0.5) {
                this.log(`${this.opponentPokemon.name} is sleeping...`);
                await this.wait(1500);
                this.opponentPokemon.status = null; // Wake up
                this.log(`${this.opponentPokemon.name} woke up!`);
                await this.wait(1000);
            } else {
                this.log(`${this.opponentPokemon.name} is fast asleep.`);
                await this.wait(1500);
                this.turn = 'player';
                this.showMainMenu();
                return;
            }
        }

        // Random Move
        const skills = this.opponentPokemon.skills;
        const skill = skills[Math.floor(Math.random() * skills.length)];
        
        this.log(`Enemy ${this.opponentPokemon.name} used ${skill.name}!`);
        await this.wait(1000);

        this.applySkill(this.opponentPokemon, this.playerPokemon, skill);
        this.updateUI();

        if (this.playerPokemon.isFainted()) {
            this.log(`${this.playerPokemon.name} fainted! You lost...`);
            await this.wait(2000);
            this.endBattle(false);
        } else {
            this.turn = 'player';
            this.showMainMenu();
        }
    }

    endTurn() {
        // Check for Poison damage on opponent
        if (this.opponentPokemon.status === SKILL_EFFECTS.POISON) {
            const dmg = Math.floor(this.opponentPokemon.maxHp / 8);
            this.opponentPokemon.takeDamage(dmg);
            this.log(`${this.opponentPokemon.name} is hurt by poison!`);
            this.updateUI();
        }
        
        if (this.opponentPokemon.isFainted()) {
             // Handle faint from poison
             this.log(`${this.opponentPokemon.name} fainted!`);
             setTimeout(() => this.endBattle(true), 2000);
             return;
        }

        this.turn = 'enemy';
        this.enemyTurn();
    }

    applySkill(user, target, skill) {
        // Accuracy Check
        if (Math.random() > skill.accuracy) {
            this.log("But it missed!");
            return;
        }

        // Damage Calculation
        let damage = 0;
        if (skill.power > 0) {
            const multiplier = TYPE_CHART[skill.type][target.type] || 1;
            const buff = user.buffs.attack || 1;
            
            // Simple formula: Power * (Atk/Def) * Type * Buff
            // Avoiding zero div
            const def = target.defense || 1;
            const atk = user.attack || 1;
            
            damage = Math.floor((skill.power * (atk / def) * multiplier * buff) / 2);
            // Ensure at least 1 dmg if power > 0
            damage = Math.max(1, damage);

            target.takeDamage(damage);
            
            let effectiveness = "";
            if (multiplier > 1) effectiveness = " It's super effective!";
            if (multiplier < 1) effectiveness = " It's not very effective...";
            
             // We can't immediately log here because we overwrite the "Used X" message too fast if we are not careful
             // For now, let's just apply damage.
        }

        // Effects
        if (skill.effect === SKILL_EFFECTS.POISON) {
             target.status = SKILL_EFFECTS.POISON;
             this.log(`${target.name} was poisoned!`);
        } else if (skill.effect === SKILL_EFFECTS.SLEEP) {
             target.status = SKILL_EFFECTS.SLEEP;
             this.log(`${target.name} fell asleep!`);
        } else if (skill.effect === SKILL_EFFECTS.BUFF_DMG) {
             user.buffs.attack *= 1.5;
             this.log(`${user.name}'s attack rose!`);
        }
    }

    tryCatch() {
        if (this.turn !== 'player') return;

        const hpPercent = this.opponentPokemon.hp / this.opponentPokemon.maxHp;
        // Catch rate: Lower HP = higher chance.
        // If 100% HP -> 0% chance (hard mode). Let's make it 20% Base + (1-HP%)*80%
        // So 10% HP => 20 + 0.9*80 = 92%
        // Full HP => 20%
        
        const catchChance = 0.2 + (1.0 - hpPercent) * 0.8;
        
        this.log(`You threw a Pokeball!`);
        this.ui.actions.classList.add('hidden'); // Hide menu during catch attempt

        setTimeout(() => {
            if (Math.random() < catchChance) {
                this.log(`Gotcha! ${this.opponentPokemon.name} was caught!`);
                setTimeout(() => {
                    this.endBattle(true, this.opponentPokemon);
                }, 2000);
            } else {
                this.log(`Oh no! The Pokemon broke free!`);
                setTimeout(() => {
                    this.endTurn();
                }, 1500);
            }
        }, 1000);
    }

    tryRun() {
        if (this.turn !== 'player') return;
        
        if (Math.random() > 0.5) {
            this.log("Got away safely!");
            setTimeout(() => this.endBattle(false), 1000);
        } else {
            this.log("Can't escape!");
            setTimeout(() => this.endTurn(), 1000);
        }
    }

    endBattle(won, caughtPokemon = null) {
        this.isOver = true;
        this.ui.container.classList.add('hidden');
        this.onEnd(won, caughtPokemon);
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
