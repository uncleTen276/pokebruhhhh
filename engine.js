class Engine {
    constructor() {
        this.lastTime = 0;
        this.running = false;
        this.update = () => {};
        this.render = () => {};
        this.keys = {};
        
        window.addEventListener('keydown', (e) => this.keys[e.key] = true);
        window.addEventListener('keyup', (e) => this.keys[e.key] = false);
    }

    start(updateFn, renderFn) {
        this.update = updateFn;
        this.render = renderFn;
        this.running = true;
        requestAnimationFrame((time) => this.loop(time));
    }

    loop(time) {
        if (!this.running) return;

        const deltaTime = (time - this.lastTime) / 1000;
        this.lastTime = time;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame((time) => this.loop(time));
    }

    isKeyDown(key) {
        return !!this.keys[key];
    }
}
