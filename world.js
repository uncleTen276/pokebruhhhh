class World {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.TILE_SIZE = 40;
        
        // Player
        this.player = {
            x: 400,
            y: 300,
            speed: 200, // pixels per second
            size: 30,
            animTimer: 0,
            isMoving: false
        };

        // Camera
        this.camera = {
            x: 0,
            y: 0,
            width: 800,
            height: 600
        };

        // Random Encounter
        this.steps = 0;
        this.encounterChance = 0.05; 

        // Generate Map Decorations
        this.decorations = [];
        this.generateMap();

        // Helper to load and process image (remove background)
        this.loadProcessedImage('player.png', (img) => {
            this.playerImage = img;
        });

        this.loadProcessedImage('tree.png', (img) => {
            this.treeImage = img;
        }, [255, 0, 255]); // Magenta Key
        
        this.loadProcessedImage('grass.png', (img) => {
            this.grassImage = img;
        }, [255, 0, 255]); // Magenta Key

        this.loadProcessedImage('player_surf.png', (img) => {
            this.surfImage = img;
        }, [255, 0, 255]); // Magenta Key

        // Water Tile (No key needed, it's a tile)
        this.loadProcessedImage('water.png', (img) => {
            this.waterImage = img;
        });
    }

    loadProcessedImage(src, onLoad, keyColor = null) {
        const img = new Image();
        img.src = src;
        img.onload = () => {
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
                 // Auto-detect from top-left
                 bgR = data[0];
                 bgG = data[1];
                 bgB = data[2];
             }

             // Iterate and remove background
             for (let i = 0; i < data.length; i += 4) {
                 const r = data[i];
                 const g = data[i+1];
                 const b = data[i+2];

                 // Strict match for explicit key, loose for auto
                 const threshold = keyColor ? 10 : 30;

                 if (Math.abs(r - bgR) < threshold && Math.abs(g - bgG) < threshold && Math.abs(b - bgB) < threshold) {
                      data[i+3] = 0;
                 }
             }
             
             ctx.putImageData(imageData, 0, 0);
             
             const finalImg = new Image();
             finalImg.src = c.toDataURL();
             onLoad(finalImg);
        };
    }


    generateMap() {
        // 1. Background is implicitly Grass (handled in render)
        
        // Tile Sheet loaded in constructor via helper

        // 2. Generate Water patches (Walkable for now to find water pokemon)
        for (let i = 0; i < 15; i++) {
            this.decorations.push({
                type: 'water',
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                w: 80 + Math.random() * 120,
                h: 80 + Math.random() * 120
            });
        }

        const isOverlappingWater = (x, y, w, h) => {
            for (const deco of this.decorations) {
                if (deco.type === 'water') {
                    // Standard AABB Collision
                    // A: Object, B: Water
                    if (x < deco.x + deco.w &&
                        x + w > deco.x &&
                        y < deco.y + deco.h &&
                        y + h > deco.y) {
                        return true;
                    }
                }
            }
            return false;
        };

        // 3. Generate Trees (Obstacles)
        for (let i = 0; i < 200; i++) {
            let x, y, safe = false;
            // Retry up to 10 times to find a safe spot
            for (let attempt = 0; attempt < 10; attempt++) {
                x = Math.random() * this.width;
                y = Math.random() * this.height;
                // Tree collision box is approx 30x30 centered-ish relative to sprite?
                // Visual size 40? Render draws it at x-30.
                // Let's assume the "base" is what matters. Base is at x,y?
                // In render: ctx.drawImage(this.treeImage, deco.x - 30, deco.y - 60...);
                // The logical position 'deco.x, deco.y' is the base center.
                // So let's check a box around that logical position.
                // Box: [x-10, y-10, 20, 20] just to keep the base out of water.
                if (!isOverlappingWater(x - 10, y - 10, 20, 20)) {
                    safe = true;
                    break;
                }
            }
            if (safe) {
                this.decorations.push({
                    type: 'tree',
                    x: x,
                    y: y,
                    size: 40, // Visual size
                    w: 30, h: 30 // Collision box
                });
            }
        }

        // 4. Generate Tall Grass (Encounter Zones)
        for (let i = 0; i < 400; i++) {
            let x, y, safe = false;
             for (let attempt = 0; attempt < 10; attempt++) {
                x = Math.random() * this.width;
                y = Math.random() * this.height;
                // Grass is drawn at x,y with size 40x40
                if (!isOverlappingWater(x, y, 40, 40)) {
                    safe = true;
                    break;
                }
            }
            if (safe) {
                this.decorations.push({
                    type: 'tall_grass',
                    x: x,
                    y: y,
                    size: 40
                });
            }
        }

        // 5. Generate Flowers (Visual)
        for (let i = 0; i < 200; i++) {
             let x, y, safe = false;
             for (let attempt = 0; attempt < 10; attempt++) {
                x = Math.random() * this.width;
                y = Math.random() * this.height;
                // Flowers are drawn as circle radius check?
                // Let's just use small box at x,y
                if (!isOverlappingWater(x - 5, y - 5, 10, 10)) {
                    safe = true;
                    break;
                }
            }
            if (safe) {
                this.decorations.push({
                    type: 'flower',
                    x: x,
                    y: y,
                    size: 3 + Math.random() * 5,
                    color: Math.random() > 0.5 ? '#FFEB3B' : '#E91E63'
                });
            }
        }
    }


    update(dt, engine, onEncounter) {
        let moved = false;
        const speed = this.player.speed * dt;

        let nextX = this.player.x;
        let nextY = this.player.y;

        if (engine.isKeyDown('ArrowUp')) { nextY -= speed; moved = true; }
        if (engine.isKeyDown('ArrowDown')) { nextY += speed; moved = true; }
        if (engine.isKeyDown('ArrowLeft')) { nextX -= speed; moved = true; }
        if (engine.isKeyDown('ArrowRight')) { nextX += speed; moved = true; }

        this.player.isMoving = moved;

        // Collision Check (Trees are solid)
        let collided = false;
        let terrainType = 'normal'; // 'normal', 'grass', 'water'

        // Check decorations
        for (const deco of this.decorations) {
            // Tree Collision
            if (deco.type === 'tree') {
                // Simple circle/box distance check
                // For tree, center base is roughly x, y + size/2
                // Let's us simple box for now
                if (nextX > deco.x - 20 && nextX < deco.x + 20 &&
                    nextY > deco.y - 10 && nextY < deco.y + 30) {
                    collided = true;
                }
            } 
            // Water Intersection (Sets terrain to water)
            else if (deco.type === 'water') {
                if (nextX > deco.x && nextX < deco.x + deco.w &&
                    nextY > deco.y && nextY < deco.y + deco.h) {
                    terrainType = 'water';
                }
            }
            // Tall Grass Intersection
            else if (deco.type === 'tall_grass') {
                 if (nextX > deco.x && nextX < deco.x + deco.size &&
                    nextY > deco.y && nextY < deco.y + deco.size) {
                    terrainType = 'grass';
                }
            }
        }

        // Update player terrain state
        this.player.terrain = terrainType;

        if (!collided) {
            this.player.x = nextX;
            this.player.y = nextY;
        }

        // Clamp player
        this.player.x = Math.max(0, Math.min(this.width, this.player.x));
        this.player.y = Math.max(0, Math.min(this.height, this.player.y));

        // Update Camera to follow player
        this.camera.x = this.player.x - this.camera.width / 2;
        this.camera.y = this.player.y - this.camera.height / 2;

        // Clamp Camera
        this.camera.x = Math.max(0, Math.min(this.width - this.camera.width, this.camera.x));
        this.camera.y = Math.max(0, Math.min(this.height - this.camera.height, this.camera.y));

        // Random Encounters (Only in Grass or Water)
        if (moved && !collided) {
            if (terrainType === 'grass' || terrainType === 'water') {
                if (Math.random() < 0.008) { // Chance per frame
                     onEncounter(terrainType);
                }
            }
        }
    }

    render(ctx) {
        // Draw Grass Background
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(0, 0, this.camera.width, this.camera.height);

        ctx.save();
        // Shift by camera
        ctx.translate(-this.camera.x, -this.camera.y);

        // Render visible world bounds background (lighter green for the map area)
        ctx.fillStyle = '#66BB6A'; 
        ctx.fillRect(0, 0, this.width, this.height);

        // Draw Decorations
        this.decorations.forEach(deco => {
            if (deco.type === 'water') {
                if (this.waterImage && this.waterImage.complete) {
                    // Create pattern if not cached or just create every frame (optimization: cache it)
                    if (!this.waterPattern) {
                         this.waterPattern = ctx.createPattern(this.waterImage, 'repeat');
                    }
                    ctx.fillStyle = this.waterPattern;
                } else {
                    ctx.fillStyle = 'rgba(33, 150, 243, 0.6)'; // Fallback
                }
                
                // Draw with offset adjustment? 
                // fillRect with pattern uses canvas origin.
                // Since we translate the context by -camera.x, -camera.y, the 0,0 of pattern 
                // aligns with world 0,0 which is perfect for seamless tiling across objects.
                
                ctx.fillRect(deco.x, deco.y, deco.w, deco.h);

                // Optional: Simple shoreline border
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.lineWidth = 2;
                ctx.strokeRect(deco.x, deco.y, deco.w, deco.h);
            }
            else if (deco.type === 'tall_grass') {
                if (this.grassImage && this.grassImage.complete) {
                    ctx.drawImage(this.grassImage, deco.x, deco.y, 40, 40);
                } else {
                    ctx.fillStyle = '#2E7D32'; // Dark green fallback
                    ctx.fillRect(deco.x, deco.y, 40, 40);
                }
            }
            else if (deco.type === 'flower') {
                ctx.fillStyle = deco.color;
                ctx.beginPath();
                ctx.arc(deco.x, deco.y, deco.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Draw Player
        // Draw Player Sprite
        // Draw Player Sprite
        if (this.player.terrain === 'water' && this.surfImage && this.surfImage.complete) {
            // Draw Surfing Mount
            const drawSize = this.player.size * 3; // Make it a bit bigger for the dragon
             // Bobbing animation for water
            let bobY = Math.sin(Date.now() / 300) * 5;
            
            ctx.drawImage(this.surfImage, 
                this.player.x - drawSize / 2, 
                this.player.y - drawSize / 2 + bobY, 
                drawSize, drawSize);
        }
        else if (this.playerImage && this.playerImage.complete) {
            const frameCount = 4;
            const spriteSizeW = this.playerImage.width / 2; // Assuming 2x2 grid based on typical generation
            const spriteSizeH = this.playerImage.height / 2;
            
            // Frame calculation
            let frameX = 0;
            let frameY = 0;

            if (this.player.isMoving) {
                // Update animation frame
                this.player.animTimer = (this.player.animTimer || 0) + 0.15; // Speed of animation
                const frameIndex = Math.floor(this.player.animTimer) % 4; // 0, 1, 2, 3

                // Map linear index 0-3 to 2x2 grid coordinates
                frameX = (frameIndex % 2) * spriteSizeW;
                frameY = Math.floor(frameIndex / 2) * spriteSizeH;
            } else {
                this.player.animTimer = 0;
            }

            const drawSize = this.player.size * 2; 

            ctx.drawImage(this.playerImage, 
                frameX, frameY, spriteSizeW, spriteSizeH, // Source clip
                this.player.x - drawSize / 2, 
                this.player.y - drawSize / 2, 
                drawSize, drawSize); // Dest draw
        } else {
            // Fallback if image not loaded yet
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(this.player.x, this.player.y + 10, this.player.size / 2, this.player.size / 4, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Body
            ctx.fillStyle = '#FF5722'; 
            ctx.beginPath();
            ctx.arc(this.player.x, this.player.y, this.player.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw Trees (Above player if y is greater? Simple painter's alg for now: just draw after usually covers, but if we want depth sort we need to sort everything by Y. Skipping complex sort for this task).
        // Let's draw trees last to simulate "overhead" view or covering? No, if player walks behind tree, player should be hidden.
        // We need rudimentary Y-sorting.
        
        const renderList = [];
        // Add player to render list
        renderList.push({
            type: 'player',
            y: this.player.y,
            draw: () => { /* Player draw logic is above, let's keep it separate or refactor? */ }
        });

        // Actually, simple approach: Draw Water/Floor -> Draw "Below" Decorations -> Draw Player -> Draw "Above" Decorations (Trees?)
        // Trees usually block view.
        // Let's just draw Trees AFTER player for now so they cover the player (walking under trees).
        // Trees drawn after/above player if they are "below" y (simple layering)
        // Ideally we sort by Y. For now, let's just loop again for trees.
        this.decorations.forEach(deco => {
            if (deco.type === 'tree') {
                if (this.treeImage && this.treeImage.complete) {
                    // Draw tree centered on base. Size was 64x128 in generation but we scale to fit game scale.
                    // Visual size is 40 in map gen, let's draw it larger visually?
                    // Let's preserve aspect ratio roughly. Tree is 1:2.
                    // Only draw it slightly larger than collision box.
                    ctx.drawImage(this.treeImage, deco.x - 30, deco.y - 60, 60, 80); 
                } else {
                    ctx.fillStyle = '#1B5E20';
                    ctx.beginPath();
                    ctx.arc(deco.x, deco.y, deco.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        });

        ctx.restore();
    }
}
