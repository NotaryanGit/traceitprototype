/* ==========================================================================
   TRACEIT - Core Application Logic (Minimalistic)
   ========================================================================== */

// ============================================================================
// MOCK DATA ENGINE
// ============================================================================

const MockData = {
    generateNetwork() {
        const accounts = [];
        const transactions = [];
        const communities = [];
        
        // Account templates
        const templates = [
            { prefix: 'CORP', count: 25, risk: 'normal' },
            { prefix: 'RET', count: 35, risk: 'normal' },
            { prefix: 'SME', count: 20, risk: 'verification' },
            { prefix: 'MULE', count: 12, risk: 'priority' },
            { prefix: 'LAYER', count: 18, risk: 'priority' },
            { prefix: 'RING', count: 10, risk: 'priority' },
            { prefix: 'RAPID', count: 8, risk: 'priority' }
        ];
        
        let id = 1;
        templates.forEach(t => {
            for (let i = 0; i < t.count; i++) {
                const accId = `${t.prefix}-${String(id++).padStart(4, '0')}`;
                accounts.push({
                    id: accId, risk: t.risk, label: accId,
                    x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null,
                    degree: 0, inDegree: 0, outDegree: 0,
                    totalIn: 0, totalOut: 0, txnCount: 0, flaggedCount: 0,
                    community: -1, anomalyScore: t.risk === 'normal' ? Math.random() * 0.3 : 0.6 + Math.random() * 0.35,
                    patterns: []
                });
            }
        });
        
        const suspicious = accounts.filter(a => a.risk !== 'normal');
        const normal = accounts.filter(a => a.risk === 'normal');
        
        // Normal transactions
        for (let i = 0; i < 600; i++) {
            const from = normal[Math.floor(Math.random() * normal.length)];
            const to = normal[Math.floor(Math.random() * normal.length)];
            if (from.id !== to.id) {
                const amount = 1000 + Math.random() * 50000;
                const ts = Date.now() - Math.random() * 30 * 86400000;
                transactions.push({ id: `TXN-${String(i).padStart(6,'0')}`, from: from.id, to: to.id, amount, timestamp: ts, suspicious: false, pattern: null });
                from.outDegree++; from.totalOut += amount; from.txnCount++;
                to.inDegree++; to.totalIn += amount; to.txnCount++;
            }
        }
        
        // Mule patterns
        const mules = accounts.filter(a => a.id.startsWith('MULE'));
        mules.forEach((mule, i) => {
            const srcs = normal.slice(i * 3, i * 3 + 3);
            const tgts = normal.slice((i * 2) % normal.length, (i * 2 + 2) % normal.length);
            if (tgts.length === 0) tgts.push(normal[0], normal[1]);
            srcs.forEach((s, si) => {
                const amt = 5000 + Math.random() * 15000;
                const bt = Date.now() - Math.random() * 86400000;
                transactions.push({ id: `TXN-MULE-${mule.id}-IN-${si}`, from: s.id, to: mule.id, amount: amt, timestamp: bt, suspicious: true, pattern: 'mule' });
                s.outDegree++; s.totalOut += amt; s.txnCount++;
                mule.inDegree++; mule.totalIn += amt; mule.txnCount++; mule.flaggedCount++; mule.patterns.push('mule');
            });
            tgts.forEach((t, ti) => {
                const amt = 4800 + Math.random() * 14000;
                const bt = Date.now() - Math.random() * 86400000 + 1800000;
                transactions.push({ id: `TXN-MULE-${mule.id}-OUT-${ti}`, from: mule.id, to: t.id, amount: amt, timestamp: bt, suspicious: true, pattern: 'mule' });
                mule.outDegree++; mule.totalOut += amt; mule.txnCount++; mule.flaggedCount++;
                t.inDegree++; t.totalIn += amt; t.txnCount++;
            });
        });
        
        // Layering chains
        const layers = accounts.filter(a => a.id.startsWith('LAYER'));
        for (let i = 0; i < 6; i++) {
            const len = 4 + Math.floor(Math.random() * 3);
            const chain = [normal[Math.floor(Math.random() * normal.length)]];
            for (let j = 0; j < len - 1; j++) chain.push(layers[(i * 3 + j) % layers.length]);
            chain.push(normal[Math.floor(Math.random() * normal.length)]);
            
            let amt = 50000 + Math.random() * 200000;
            const bt = Date.now() - Math.random() * 48 * 3600000;
            for (let j = 0; j < chain.length - 1; j++) {
                amt *= 0.9 + Math.random() * 0.15;
                const tt = bt + j * (30 + Math.random() * 120) * 60000;
                transactions.push({ id: `TXN-LAYER-${i}-${j}`, from: chain[j].id, to: chain[j+1].id, amount: amt, timestamp: tt, suspicious: true, pattern: 'layering' });
                chain[j].outDegree++; chain[j].totalOut += amt; chain[j].txnCount++;
                if (chain[j].id.startsWith('LAYER')) { chain[j].flaggedCount++; chain[j].patterns.push('layering'); }
                chain[j+1].inDegree++; chain[j+1].totalIn += amt; chain[j+1].txnCount++;
                if (chain[j+1].id.startsWith('LAYER')) { chain[j+1].flaggedCount++; chain[j+1].patterns.push('layering'); }
            }
        }
        
        // Circular
        const rings = accounts.filter(a => a.id.startsWith('RING'));
        for (let i = 0; i < 4; i++) {
            const size = 4 + Math.floor(Math.random() * 3);
            const cycle = rings.slice(i * 3, i * 3 + size);
            if (cycle.length < 3) continue;
            const baseAmt = 25000 + Math.random() * 50000;
            const bt = Date.now() - Math.random() * 72 * 3600000;
            for (let j = 0; j < cycle.length; j++) {
                const amt = baseAmt * (0.92 + Math.random() * 0.12);
                const tt = bt + j * (60 + Math.random() * 180) * 60000;
                const from = cycle[j], to = cycle[(j+1) % cycle.length];
                transactions.push({ id: `TXN-RING-${i}-${j}`, from: from.id, to: to.id, amount: amt, timestamp: tt, suspicious: true, pattern: 'circular' });
                from.outDegree++; from.totalOut += amt; from.txnCount++; from.flaggedCount++; from.patterns.push('circular');
                to.inDegree++; to.totalIn += amt; to.txnCount++; to.flaggedCount++; to.patterns.push('circular');
            }
        }
        
        // Rapid
        const rapids = accounts.filter(a => a.id.startsWith('RAPID'));
        rapids.forEach((acc, i) => {
            const bursts = 5 + Math.floor(Math.random() * 5);
            const bt = Date.now() - Math.random() * 3600000;
            for (let j = 0; j < bursts; j++) {
                const from = normal[Math.floor(Math.random() * normal.length)];
                const to = normal[Math.floor(Math.random() * normal.length)];
                const amt = 1000 + Math.random() * 8000;
                const tt = bt + j * (1 + Math.random() * 5) * 60000;
                transactions.push({ id: `TXN-RAPID-${i}-IN-${j}`, from: from.id, to: acc.id, amount: amt, timestamp: tt, suspicious: true, pattern: 'rapid' });
                from.outDegree++; from.totalOut += amt; from.txnCount++;
                acc.inDegree++; acc.totalIn += amt; acc.txnCount++; acc.flaggedCount++; acc.patterns.push('rapid');
                const ot = tt + (1 + Math.random() * 3) * 60000;
                const oamt = amt * (0.95 + Math.random() * 0.1);
                transactions.push({ id: `TXN-RAPID-${i}-OUT-${j}`, from: acc.id, to: to.id, amount: oamt, timestamp: ot, suspicious: true, pattern: 'rapid' });
                acc.outDegree++; acc.totalOut += oamt; acc.txnCount++; acc.flaggedCount++;
                to.inDegree++; to.totalIn += oamt; to.txnCount++;
            }
        });
        
        // Degree calc
        accounts.forEach(a => { a.degree = a.inDegree + a.outDegree; });
        
        // Communities
        this.assignCommunities(accounts, transactions, communities);
        
        return { accounts, transactions, communities };
    },
    
    assignCommunities(accounts, transactions, communities) {
        const adj = new Map();
        accounts.forEach(a => adj.set(a.id, new Set()));
        transactions.forEach(t => { adj.get(t.from).add(t.to); adj.get(t.to).add(t.from); });
        
        const visited = new Set();
        let cid = 0;
        
        accounts.forEach(acc => {
            if (visited.has(acc.id)) return;
            const comp = [];
            const q = [acc.id];
            visited.add(acc.id);
            while (q.length) {
                const cur = q.shift();
                const a = accounts.find(x => x.id === cur);
                if (a) { a.community = cid; comp.push(a); }
                adj.get(cur).forEach(n => { if (!visited.has(n)) { visited.add(n); q.push(n); } });
            }
            if (comp.length > 2) {
                const sus = comp.filter(a => a.risk !== 'normal').length;
                const rl = sus / comp.length > 0.3 ? 'priority' : sus > 0 ? 'verification' : 'normal';
                communities.push({ id: cid, name: `Community ${cid+1}`, accounts: comp.map(a=>a.id), size: comp.length, suspiciousCount: sus, riskLevel: rl, modularity: 0.3 + Math.random() * 0.4 });
                cid++;
            }
        });
        
        const remaining = accounts.filter(a => a.risk === 'normal' && a.community === -1);
        for (let i = 0; i < 3 && remaining.length > 8; i++) {
            const sz = 8 + Math.floor(Math.random() * 10);
            const grp = remaining.splice(0, sz);
            grp.forEach(a => a.community = cid);
            communities.push({ id: cid, name: `Community ${cid+1}`, accounts: grp.map(a=>a.id), size: grp.length, suspiciousCount: 0, riskLevel: 'normal', modularity: 0.2 + Math.random() * 0.3 });
            cid++;
        }
    },
    
    findPaths(accounts, transactions, startId, maxDepth, direction, timeWindow) {
        const adj = new Map();
        accounts.forEach(a => adj.set(a.id, []));
        transactions.forEach(t => {
            if (timeWindow && (Date.now() - t.timestamp) > timeWindow) return;
            if (direction === 'forward' || direction === 'both') adj.get(t.from).push({ to: t.to, amount: t.amount, timestamp: t.timestamp, id: t.id, suspicious: t.suspicious, pattern: t.pattern });
            if (direction === 'backward' || direction === 'both') adj.get(t.to).push({ to: t.from, amount: t.amount, timestamp: t.timestamp, id: t.id, suspicious: t.suspicious, pattern: t.pattern, reverse: true });
        });
        
        const paths = [];
        const circular = [];
        
        function dfs(cur, target, path, visited, depth) {
            if (depth > maxDepth) return;
            const neigh = adj.get(cur) || [];
            for (const e of neigh) {
                if (e.to === target && path.length >= 2) {
                    circular.push({ path: [...path, { account: e.to, edge: e }], length: path.length + 1, totalAmount: path.reduce((s,p)=>s+(p.edge?.amount||0),0) + e.amount, circular: true });
                    continue;
                }
                if (visited.has(e.to)) continue;
                const np = [...path, { account: cur, edge: e }];
                visited.add(e.to);
                if (depth === maxDepth || (adj.get(e.to)||[]).length === 0) paths.push({ path: [...np, { account: e.to, edge: null }], length: np.length + 1, totalAmount: np.reduce((s,p)=>s+(p.edge?.amount||0),0), circular: false });
                else dfs(e.to, target, np, visited, depth + 1);
                visited.delete(e.to);
            }
        }
        
        const start = accounts.find(a => a.id === startId);
        if (!start) return { paths: [], circularPaths: [] };
        
        const visited = new Set([startId]);
        dfs(startId, startId, [], visited, 0);
        
        const susTargets = accounts.filter(a => a.risk !== 'normal' && a.id !== startId).map(a => a.id);
        function dfsFwd(cur, path, visited, depth) {
            if (depth > maxDepth) return;
            const neigh = adj.get(cur) || [];
            for (const e of neigh) {
                if (visited.has(e.to)) continue;
                const np = [...path, { account: cur, edge: e }];
                visited.add(e.to);
                if (susTargets.includes(e.to) || depth === maxDepth || neigh.length === 0) paths.push({ path: [...np, { account: e.to, edge: null }], length: np.length + 1, totalAmount: np.reduce((s,p)=>s+(p.edge?.amount||0),0), circular: false, targetSuspicious: susTargets.includes(e.to) });
                else dfsFwd(e.to, np, visited, depth + 1);
                visited.delete(e.to);
            }
        }
        dfsFwd(startId, [], new Set([startId]), 0);
        
        paths.sort((a,b) => (b.targetSuspicious - a.targetSuspicious) || a.length - b.length);
        return { paths: paths.slice(0, 15), circularPaths: circular.slice(0, 8) };
    },
    
    calcRisk(accounts, weights, communities) {
        accounts.forEach(acc => {
            let ps = 0, pc = {};
            acc.patterns.forEach(p => pc[p] = (pc[p]||0)+1);
            if (pc.mule) ps += 30 * Math.min(pc.mule/3,1);
            if (pc.layering) ps += 35 * Math.min(pc.layering/2,1);
            if (pc.circular) ps += 40 * Math.min(pc.circular/2,1);
            if (pc.rapid) ps += 25 * Math.min(pc.rapid/5,1);
            if (pc.unusual) ps += 20 * Math.min(pc.unusual/2,1);
            acc.patternScore = Math.min(ps, 100);
            
            const comm = communities.find(c => c.id === acc.community);
            acc.communityScore = comm ? (comm.riskLevel === 'priority' ? 80 : comm.riskLevel === 'verification' ? 45 : 10) : 10;
            acc.pathScore = acc.flaggedCount > 0 ? Math.min(20 + acc.flaggedCount * 5, 80) : 5;
            
            const w = weights || { iforest: 25, patterns: 35, community: 20, path: 20 };
            acc.riskScore = Math.round(acc.anomalyScore * 100 * w.iforest/100 + acc.patternScore * w.patterns/100 + acc.communityScore * w.community/100 + acc.pathScore * w.path/100);
            acc.category = acc.riskScore >= 66 ? 'priority' : acc.riskScore >= 31 ? 'verification' : 'normal';
        });
    },
    
    propagate(accounts, transactions, depth, decay) {
        const adj = new Map();
        accounts.forEach(a => adj.set(a.id, []));
        transactions.forEach(t => { adj.get(t.from).push(t.to); adj.get(t.to).push(t.from); });
        
        const base = new Map(accounts.map(a => [a.id, a.riskScore]));
        const prop = new Map(base);
        
        for (let d = 1; d <= depth; d++) {
            const cur = new Map(prop);
            accounts.forEach(a => {
                const n = adj.get(a.id) || [];
                if (!n.length) return;
                let inf = 0;
                n.forEach(nid => inf += cur.get(nid) || 0);
                const avg = inf / n.length;
                prop.set(a.id, Math.max(base.get(a.id), Math.round(avg * Math.pow(decay, d))));
            });
        }
        
        accounts.forEach(a => {
            a.propagatedScore = prop.get(a.id);
            a.riskIncrease = a.propagatedScore - base.get(a.id);
            a.propagatedCategory = a.propagatedScore >= 66 ? 'priority' : a.propagatedScore >= 31 ? 'verification' : 'normal';
        });
    },
    
    async sha256(str) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
    },
    
    simpleHash(str) {
        let h = 0;
        for (let i = 0; i < str.length; i++) { h = ((h << 5) - h) + str.charCodeAt(i); h |= 0; }
        return Math.abs(h).toString(16).padStart(64, '0').slice(0, 64);
    }
};

// ============================================================================
// CHART RENDERING (Canvas API)
// ============================================================================

const Charts = {
    drawLine(ctx, width, height, labels, datasets, options = {}) {
        const pad = { top: 20, right: 10, bottom: 30, left: 50 };
        const cw = width - pad.left - pad.right;
        const ch = height - pad.top - pad.bottom;
        
        ctx.clearRect(0, 0, width, height);
        ctx.font = '11px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Find min/max
        let min = Infinity, max = -Infinity;
        datasets.forEach(d => { if (!d.hidden) d.data.forEach(v => { min = Math.min(min, v); max = Math.max(max, v); }); });
        min = Math.min(0, min * 0.9);
        max = max * 1.1 || 1;
        
        // Axes
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, pad.top);
        ctx.lineTo(pad.left, height - pad.bottom);
        ctx.lineTo(width - pad.right, height - pad.bottom);
        ctx.stroke();
        
        // Y grid & labels
        ctx.fillStyle = '#888';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = pad.top + (i/5) * ch;
            const val = max - (i/5) * (max - min);
            ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
            ctx.fillText(val.toLocaleString(undefined,{maximumFractionDigits:0}), pad.left - 8, y);
        }
        
        // X labels
        ctx.fillStyle = '#555';
        ctx.textAlign = 'center';
        labels.forEach((l, i) => {
            const x = pad.left + (i/(labels.length-1)) * cw;
            ctx.fillText(l, x, height - pad.bottom + 18);
        });
        
        // Lines
        datasets.forEach((ds, di) => {
            if (ds.hidden) return;
            ctx.strokeStyle = ds.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ds.data.forEach((v, i) => {
                const x = pad.left + (i/(labels.length-1)) * cw;
                const y = pad.top + ch - ((v - min)/(max-min)) * ch;
                if (i === 0) ctx.moveTo(x, y);
                else {
                    const px = pad.left + ((i-1)/(labels.length-1)) * cw;
                    ctx.quadraticCurveTo((px+x)/2, y, x, y);
                }
            });
            ctx.stroke();
            
            if (ds.fill) {
                ctx.fillStyle = ds.fillColor || ds.color + '20';
                ctx.lineTo(width - pad.right, height - pad.bottom);
                ctx.lineTo(pad.left, height - pad.bottom);
                ctx.closePath();
                ctx.fill();
            }
        });
    },
    
    drawDoughnut(ctx, width, height, labels, data, colors) {
        const cx = width / 2, cy = height / 2;
        const r = Math.min(width, height) / 2 - 20;
        const ir = r * 0.65;
        const total = data.reduce((a,b)=>a+b,0);
        
        ctx.clearRect(0, 0, width, height);
        
        let a = -Math.PI/2;
        data.forEach((v, i) => {
            const sa = (v/total) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(cx, cy, r, a, a + sa);
            ctx.arc(cx, cy, ir, a + sa, a, true);
            ctx.closePath();
            ctx.fillStyle = colors[i];
            ctx.fill();
            a += sa;
        });
        
        // Center text
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(total.toLocaleString(), cx, cy - 8);
        ctx.font = '11px Inter';
        ctx.fillStyle = '#888';
        ctx.fillText('Total', cx, cy + 16);
    },
    
    drawTimeline(ctx, width, height, labels, datasets) {
        // Multi-line chart
        const pad = { top: 20, right: 120, bottom: 30, left: 50 };
        const cw = width - pad.left - pad.right;
        const ch = height - pad.top - pad.bottom;
        
        ctx.clearRect(0, 0, width, height);
        ctx.font = '11px Inter';
        
        let max = 0;
        datasets.forEach(d => d.data.forEach(v => max = Math.max(max, v)));
        max = max * 1.2 || 1;
        
        // Axes
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, pad.top);
        ctx.lineTo(pad.left, height - pad.bottom);
        ctx.lineTo(width - pad.right, height - pad.bottom);
        ctx.stroke();
        
        // Y grid
        ctx.fillStyle = '#888';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const y = pad.top + (i/4) * ch;
            const val = Math.round(max - (i/4) * max);
            ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
            ctx.fillText(val, pad.left - 8, y);
        }
        
        // X labels
        ctx.fillStyle = '#555';
        ctx.textAlign = 'center';
        labels.forEach((l, i) => {
            const x = pad.left + (i/(labels.length-1)) * cw;
            ctx.fillText(l, x, height - pad.bottom + 18);
        });
        
        // Lines
        datasets.forEach((ds, di) => {
            if (ds.hidden) return;
            ctx.strokeStyle = ds.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ds.data.forEach((v, i) => {
                const x = pad.left + (i/(labels.length-1)) * cw;
                const y = pad.top + ch - (v/max) * ch;
                if (i === 0) ctx.moveTo(x, y);
                else {
                    const px = pad.left + ((i-1)/(labels.length-1)) * cw;
                    ctx.quadraticCurveTo((px+x)/2, y, x, y);
                }
            });
            ctx.stroke();
            
            // Points
            ctx.fillStyle = ds.color;
            ds.data.forEach((v, i) => {
                const x = pad.left + (i/(labels.length-1)) * cw;
                const y = pad.top + ch - (v/max) * ch;
                ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI*2); ctx.fill();
            });
        });
        
        // Legend
        ctx.textAlign = 'left';
        ctx.font = '11px Inter';
        datasets.forEach((ds, i) => {
            if (ds.hidden) return;
            const x = width - pad.right + 10;
            const y = pad.top + i * 22;
            ctx.fillStyle = ds.color;
            ctx.fillRect(x, y - 6, 12, 12);
            ctx.fillStyle = ds.hidden ? '#555' : '#fff';
            ctx.fillText(ds.label, x + 18, y + 4);
        });
    }
};

// ============================================================================
// NETWORK RENDERER
// ============================================================================

const NetworkRenderer = {
    ctx: null, width: 0, height: 0,
    transform: { x: 0, y: 0, scale: 1 },
    simulation: { alpha: 1, running: false, edges: [] },
    layoutTransition: { active: false, progress: 0, duration: 800, startTime: 0, oldPositions: new Map() },
    flowParticles: [],
    pulseEffect: { active: false, progress: 0, duration: 600 },
    
    init(canvas) {
        this.ctx = canvas.getContext('2d');
        this.resize(canvas);
    },
    
    resize(canvas) {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.width = rect.width;
        this.height = rect.height;
        canvas.width = this.width * dpr;
        canvas.height = this.height * dpr;
        canvas.style.width = this.width + 'px';
        canvas.style.height = this.height + 'px';
        this.ctx.scale(dpr, dpr);
    },
    
    setTransform() {
        this.ctx.setTransform(this.transform.scale, 0, 0, this.transform.scale, this.transform.x, this.transform.y);
    },
    
    // Start layout transition animation
    startLayoutTransition(accounts, newPositions) {
        this.layoutTransition.oldPositions.clear();
        accounts.forEach(a => {
            this.layoutTransition.oldPositions.set(a.id, { x: a.x, y: a.y });
        });
        // Apply new positions immediately to account objects
        newPositions.forEach((pos, id) => {
            const acc = accounts.find(a => a.id === id);
            if (acc) { acc.x = pos.x; acc.y = pos.y; acc.vx = 0; acc.vy = 0; }
        });
        this.layoutTransition.active = true;
        this.layoutTransition.progress = 0;
        this.layoutTransition.startTime = performance.now();
        
        // Trigger pulse effect
        this.pulseEffect.active = true;
        this.pulseEffect.progress = 0;
        
        // Spawn flow particles for suspicious edges
        this.spawnFlowParticles();
    },
    
    updateLayoutTransition() {
        if (!this.layoutTransition.active) return false;
        
        const elapsed = performance.now() - this.layoutTransition.startTime;
        this.layoutTransition.progress = Math.min(1, elapsed / this.layoutTransition.duration);
        
        // Easing function
        const eased = this.easeOutCubic(this.layoutTransition.progress);
        
        // Interpolate positions for render (but keep actual positions at target)
        this.layoutTransition.currentEased = eased;
        
        if (this.layoutTransition.progress >= 1) {
            this.layoutTransition.active = false;
            this.layoutTransition.oldPositions.clear();
            return false;
        }
        return true;
    },
    
    easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
    
    getInterpolatedPosition(account) {
        if (!this.layoutTransition.active) return { x: account.x, y: account.y };
        const oldPos = this.layoutTransition.oldPositions.get(account.id);
        if (!oldPos) return { x: account.x, y: account.y };
        const eased = this.layoutTransition.currentEased || this.layoutTransition.progress;
        return {
            x: oldPos.x + (account.x - oldPos.x) * eased,
            y: oldPos.y + (account.y - oldPos.y) * eased
        };
    },
    
    // Flow particles for animated payment direction
    spawnFlowParticles() {
        this.flowParticles = [];
        const suspiciousEdges = this.simulation.edges.filter(e => e.suspicious);
        const normalEdges = this.simulation.edges.filter(e => !e.suspicious);
        
        // Only spawn on suspicious edges (max 50) + small sample of normal edges
        suspiciousEdges.slice(0, 50).forEach(e => {
            const count = 2; // Reduced from 3
            for (let i = 0; i < count; i++) {
                this.flowParticles.push({
                    edge: e,
                    progress: Math.random(),
                    speed: 0.005 + Math.random() * 0.005, // Slightly faster
                    size: 5 + Math.random() * 2,
                    color: '#f87171',
                    alpha: 0.9
                });
            }
        });
        
        normalEdges.slice(0, 20).forEach(e => {
            if (Math.random() < 0.1) { // Only 10% of normal edges
                this.flowParticles.push({
                    edge: e,
                    progress: Math.random(),
                    speed: 0.006 + Math.random() * 0.004,
                    size: 3 + Math.random() * 1,
                    color: '#4ade80',
                    alpha: 0.6
                });
            }
        });
    },
    
    updateFlowParticles(accounts) {
        this.flowParticles = this.flowParticles.filter(p => {
            p.progress += p.speed;
            return p.progress <= 1;
        });
        
        // Respawn less frequently
        const suspiciousCount = this.flowParticles.filter(p => p.edge.suspicious).length;
        if (suspiciousCount < 80 && Math.random() < 0.01) {
            this.spawnFlowParticles();
        }
    },
    
    drawFlowParticles(accounts) {
        const ctx = this.ctx;
        this.flowParticles.forEach(p => {
            const s = accounts.find(a => a.id === p.edge.source);
            const target = accounts.find(a => a.id === p.edge.target);
            if (!s || !target) return;
            
            const from = this.getInterpolatedPosition(s);
            const to = this.getInterpolatedPosition(target);
            
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2;
            const dx = to.x - from.x, dy = to.y - from.y;
            const dist = Math.sqrt(dx*dx + dy*dy) || 1;
            const px = -dy/dist * 25, py = dx/dist * 25;
            
            // Quadratic bezier position
            const prog = p.progress;
            const x = (1-prog)*(1-prog)*from.x + 2*(1-prog)*prog*(mx + px) + prog*prog*to.x;
            const y = (1-prog)*(1-prog)*from.y + 2*(1-prog)*prog*(my + py) + prog*prog*to.y;
            
            ctx.beginPath();
            ctx.arc(x, y, p.size, 0, Math.PI*2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha * (1 - p.progress * 0.5);
            ctx.fill();
            ctx.globalAlpha = 1;
            
            // Trail effect
            if (p.edge.suspicious) {
                ctx.beginPath();
                ctx.arc(x, y, p.size * 2, 0, Math.PI*2);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = 0.15 * (1 - p.progress);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        });
    },
    
    initForce(accounts, transactions, threshold) {
        this.simulation.edges = transactions.filter(t => t.amount >= threshold).map(t => ({ source: t.from, target: t.to, amount: t.amount, suspicious: t.suspicious }));
        accounts.forEach(a => {
            if (a.x === 0 || a.y === 0) {
                a.x = this.width/2 + (Math.random()-0.5)*this.width*0.8;
                a.y = this.height/2 + (Math.random()-0.5)*this.height*0.8;
            }
            a.vx = 0; a.vy = 0; a.fx = null; a.fy = null;
        });
        this.simulation.alpha = 1;
        this.simulation.running = true;
        this.tickForce(accounts);
    },
    
    // Switch layout with animation
    switchLayout(accounts, transactions, layoutType, threshold) {
        // Always update edges for rendering
        this.simulation.edges = transactions.filter(t => t.amount >= threshold).map(t => ({ source: t.from, target: t.to, amount: t.amount, suspicious: t.suspicious }));
        
        // Store current positions
        const oldPositions = new Map();
        accounts.forEach(a => oldPositions.set(a.id, { x: a.x, y: a.y }));
        
        // Compute new positions
        let newPositions = new Map();
        if (layoutType === 'hierarchical') {
            const sorted = [...accounts].sort((a,b)=>(b.outDegree-b.inDegree)-(a.outDegree-a.inDegree));
            const levels = new Map();
            sorted.forEach((a,i)=>{ const l=Math.floor(i/12); if(!levels.has(l))levels.set(l,[]); levels.get(l).push(a); });
            const levelCount = levels.size;
            const topMargin = 60;
            const bottomMargin = 60;
            const availableHeight = this.height - topMargin - bottomMargin;
            const levelSpacing = Math.max(80, availableHeight / Math.max(1, levelCount - 1));
            let y = topMargin;
            levels.forEach((arr)=>{ 
                const sp = this.width / (arr.length + 1); 
                arr.forEach((a,i)=>{ newPositions.set(a.id, {x:sp*(i+1), y}); }); 
                y += levelSpacing; 
            });
        } else if (layoutType === 'circular') {
            const cx=this.width/2, cy=this.height/2, r=Math.min(this.width,this.height)*0.38;
            accounts.forEach((a,i)=>{ const ang=(i/accounts.length)*Math.PI*2; newPositions.set(a.id, {x:cx+Math.cos(ang)*r, y:cy+Math.sin(ang)*r}); });
        } else {
            // Force-directed: just restart simulation
            this.initForce(accounts, transactions, threshold);
            return;
        }
        
        // Apply positions immediately for rendering (transition will interpolate)
        accounts.forEach(a => {
            const np = newPositions.get(a.id);
            if (np) { a.x = np.x; a.y = np.y; a.vx = 0; a.vy = 0; }
        });
        
        // Start animated transition
        this.startLayoutTransition(accounts, newPositions);
    },
    
    tickForce(accounts) {
        if (!this.simulation.running) return;
        
        const alpha = this.simulation.alpha;
        const k = 280;  // Increased repulsion distance
        const targetEdgeLength = 120;  // Desired edge length
        
        // Repulsion - stronger, longer range
        for (let i = 0; i < accounts.length; i++) {
            const a = accounts[i];
            if (a.fx !== null) continue;
            let fx = 0, fy = 0;
            for (let j = 0; j < accounts.length; j++) {
                if (i === j) continue;
                const b = accounts[j];
                const dx = a.x - b.x, dy = a.y - b.y;
                const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                const force = (k*k)/(dist*dist) * 1.5;  // Stronger repulsion
                fx += (dx/dist) * force;
                fy += (dy/dist) * force;
            }
            a.vx += fx * alpha * 0.01;
            a.vy += fy * alpha * 0.01;
        }
        
        // Attraction - spring to target length
        const es = 0.05;
        this.simulation.edges.forEach(e => {
            const s = accounts.find(a => a.id === e.source);
            const t = accounts.find(a => a.id === e.target);
            if (!s || !t) return;
            const dx = t.x - s.x, dy = t.y - s.y;
            const dist = Math.sqrt(dx*dx + dy*dy) || 1;
            // Spring force toward target length
            const force = (dist - targetEdgeLength) * es;
            const fx = (dx/dist) * force, fy = (dy/dist) * force;
            if (s.fx === null) { s.vx += fx * alpha; s.vy += fy * alpha; }
            if (t.fx === null) { t.vx -= fx * alpha; t.vy -= fy * alpha; }
        });
        
        // Center gravity - much weaker
        const cx = this.width/2, cy = this.height/2, g = 0.001;
        accounts.forEach(a => {
            if (a.fx !== null) return;
            a.vx += (cx - a.x) * g * alpha;
            a.vy += (cy - a.y) * g * alpha;
        });
        
        // Update
        const damp = 0.88, m = 30;
        accounts.forEach(a => {
            if (a.fx !== null) { a.x = a.fx; a.y = a.fy; return; }
            a.vx *= damp; a.vy *= damp;
            a.x += a.vx * alpha;
            a.y += a.vy * alpha;
            a.x = Math.max(m, Math.min(this.width - m, a.x));
            a.y = Math.max(m, Math.min(this.height - m, a.y));
        });
        
        this.simulation.alpha *= 0.99;
        if (this.simulation.alpha > 0.01) {
            requestAnimationFrame(() => this.tickForce(accounts));
        } else {
            this.simulation.running = false;
        }
    },
    
    render(accounts, hovered, selected, filters, threshold) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        this.setTransform();
        
        const showN = filters.normal, showV = filters.verification, showP = filters.priority;
        
        // Edges
        ctx.lineWidth = 1;
        this.simulation.edges.forEach(e => {
            const s = accounts.find(a => a.id === e.source);
            const t = accounts.find(a => a.id === e.target);
            if (!s || !t) return;
            
            const sv = (s.risk==='normal'&&showN)||(s.risk==='verification'&&showV)||(s.risk==='priority'&&showP);
            const tv = (t.risk==='normal'&&showN)||(t.risk==='verification'&&showV)||(t.risk==='priority'&&showP);
            if (!sv || !tv) return;
            
            const dx = t.x - s.x, dy = t.y - s.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < 10) return;
            
            const mx = (s.x + t.x)/2, my = (s.y + t.y)/2;
            const px = -dy/dist * 25, py = dx/dist * 25;
            
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.quadraticCurveTo(mx + px, my + py, t.x, t.y);
            
            const angle = Math.atan2(t.y - (my + py), t.x - (mx + px));
            const hl = 10;
            
            if (e.suspicious) {
                ctx.strokeStyle = '#f87171';
                ctx.lineWidth = 2;
            } else {
                ctx.strokeStyle = '#444';
                ctx.lineWidth = 1;
            }
            ctx.stroke();
            
            // Arrow
            ctx.beginPath();
            ctx.moveTo(t.x, t.y);
            ctx.lineTo(t.x - hl*Math.cos(angle - Math.PI/6), t.y - hl*Math.sin(angle - Math.PI/6));
            ctx.lineTo(t.x - hl*Math.cos(angle + Math.PI/6), t.y - hl*Math.sin(angle + Math.PI/6));
            ctx.closePath();
            ctx.fillStyle = e.suspicious ? '#f87171' : '#444';
            ctx.fill();
        });
        
        // Nodes
        accounts.forEach(a => {
            const vis = (a.risk==='normal'&&showN)||(a.risk==='verification'&&showV)||(a.risk==='priority'&&showP);
            if (!vis) return;
            
            const isSel = selected === a;
            const isHov = hovered === a;
            const sz = Math.max(10, Math.min(28, 10 + Math.log(a.degree + 1) * 3.5));
            
            let fc, sc;
            if (a.risk === 'priority') { fc = '#f87171'; sc = '#fecaca'; }
            else if (a.risk === 'verification') { fc = '#facc15'; sc = '#fde68a'; }
            else { fc = '#4ade80'; sc = '#86efac'; }
            
            if (isSel || isHov) {
                ctx.shadowColor = fc;
                ctx.shadowBlur = isSel ? 18 : 10;
            } else ctx.shadowBlur = 0;
            
            ctx.beginPath();
            ctx.arc(a.x, a.y, sz, 0, Math.PI*2);
            ctx.fillStyle = fc;
            ctx.fill();
            ctx.strokeStyle = isSel ? '#fff' : sc;
            ctx.lineWidth = isSel ? 3 : isHov ? 2 : 1;
            ctx.stroke();
            
            if (a.flaggedCount > 0) {
                ctx.beginPath();
                ctx.arc(a.x, a.y, sz + 3, 0, Math.PI*2);
                ctx.strokeStyle = '#f87171';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([4,4]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            
            if (isSel || isHov || a.flaggedCount > 4 || sz > 20) {
                ctx.font = '10px Inter';
                ctx.fillStyle = '#fff';
                ctx.textAlign = 'center';
                const pos = this.getInterpolatedPosition(a);
                ctx.fillText(a.id, pos.x, pos.y - sz - 6);
            }
            
            ctx.shadowBlur = 0;
        });
        
        // Draw flow particles on top
        this.updateFlowParticles(accounts);
        this.drawFlowParticles(accounts);
        
        // Draw pulse effect
        if (this.pulseEffect.active) {
            this.pulseEffect.progress = Math.min(1, this.pulseEffect.progress + 0.02);
            if (this.pulseEffect.progress >= 1) this.pulseEffect.active = false;
            
            const radius = 200 * this.pulseEffect.progress;
            const alpha = (1 - this.pulseEffect.progress) * 0.3;
            ctx.beginPath();
            ctx.arc(this.width/2, this.height/2, radius, 0, Math.PI*2);
            ctx.strokeStyle = '#4ade80';
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    },
    
    hitTest(accounts, x, y, filters) {
        const showN = filters.normal, showV = filters.verification, showP = filters.priority;
        for (const a of accounts) {
            const vis = (a.risk==='normal'&&showN)||(a.risk==='verification'&&showV)||(a.risk==='priority'&&showP);
            if (!vis) continue;
            const pos = this.getInterpolatedPosition(a);
            const sz = Math.max(10, Math.min(28, 10 + Math.log(a.degree + 1) * 3.5)) + 6;
            const dx = pos.x - x, dy = pos.y - y;
            if (dx*dx + dy*dy < sz*sz) return a;
        }
        return null;
    }
};

// ============================================================================
// PATH RENDERER
// ============================================================================

const PathRenderer = {
    ctx: null, width: 0, height: 0,
    
    init(canvas) {
        this.ctx = canvas.getContext('2d');
        this.resize(canvas);
    },
    
    resize(canvas) {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.width = rect.width;
        this.height = rect.height;
        canvas.width = this.width * dpr;
        canvas.height = this.height * dpr;
        canvas.style.width = this.width + 'px';
        canvas.style.height = this.height + 'px';
        this.ctx.scale(dpr, dpr);
    },
    
    render(path, step, playing, accounts) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        if (!path) return;
        
        const nodes = path.path;
        const n = nodes.length;
        const spacing = Math.min(160, (this.width - 80) / Math.max(1, n - 1));
        const startX = 40;
        const cy = this.height / 2;
        
        const positions = nodes.map((nd, i) => ({
            account: nd.account,
            edge: nd.edge,
            x: startX + i * spacing,
            y: cy + (i % 2 === 0 ? -25 : 25) * (i > 0 ? 1 : 0),
            i
        }));
        
        const maxStep = playing ? step : positions.length - 1;
        
        for (let i = 0; i < Math.min(maxStep, positions.length - 1); i++) {
            const f = positions[i], t = positions[i+1];
            const mx = (f.x + t.x)/2, my = (f.y + t.y)/2 - 35;
            
            ctx.beginPath();
            ctx.moveTo(f.x, f.y);
            ctx.quadraticCurveTo(mx, my, t.x, t.y);
            
            const sus = t.edge?.suspicious;
            ctx.strokeStyle = sus ? '#f87171' : '#fff';
            ctx.lineWidth = sus ? 3 : 2;
            ctx.stroke();
            
            const dx = t.x - mx, dy = t.y - my;
            const ang = Math.atan2(dy, dx), hl = 12;
            ctx.beginPath();
            ctx.moveTo(t.x, t.y);
            ctx.lineTo(t.x - hl*Math.cos(ang - Math.PI/6), t.y - hl*Math.sin(ang - Math.PI/6));
            ctx.lineTo(t.x - hl*Math.cos(ang + Math.PI/6), t.y - hl*Math.sin(ang + Math.PI/6));
            ctx.closePath();
            ctx.fillStyle = sus ? '#f87171' : '#fff';
            ctx.fill();
            
            if (t.edge) {
                ctx.font = '10px Inter';
                ctx.fillStyle = '#888';
                ctx.textAlign = 'center';
                ctx.fillText('$' + t.edge.amount.toLocaleString(undefined,{maximumFractionDigits:0}), mx, my - 8);
            }
        }
        
        positions.forEach((p, i) => {
            const isCur = playing && i === step;
            const acc = accounts.find(a => a.id === p.account);
            const risk = acc?.risk || 'normal';
            
            let fc;
            if (risk === 'priority') fc = '#f87171';
            else if (risk === 'verification') fc = '#facc15';
            else fc = '#4ade80';
            
            if (isCur) { ctx.shadowColor = fc; ctx.shadowBlur = 20; }
            
            const r = 18;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI*2);
            ctx.fillStyle = fc;
            ctx.fill();
            ctx.strokeStyle = isCur ? '#fff' : '#333';
            ctx.lineWidth = isCur ? 3 : 2;
            ctx.stroke();
            
            ctx.font = 'bold 11px Inter';
            ctx.fillStyle = '#000';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((i+1).toString(), p.x, p.y);
            
            ctx.font = '10px JetBrains Mono';
            ctx.fillStyle = '#fff';
            ctx.textBaseline = 'top';
            ctx.fillText(p.account, p.x, p.y + r + 3);
            
            ctx.shadowBlur = 0;
        });
        
        if (path.circular) {
            ctx.font = '12px Inter';
            ctx.fillStyle = '#f87171';
            ctx.textAlign = 'center';
            ctx.fillText('⟲ CIRCULAR ROUTE', this.width/2, 25);
        }
    }
};

// ============================================================================
// COMMUNITY RENDERER
// ============================================================================

const CommunityRenderer = {
    ctx: null, width: 0, height: 0,
    nodePositions: new Map(),
    
    init(canvas) {
        this.ctx = canvas.getContext('2d');
        this.resize(canvas);
    },
    
    resize(canvas) {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.width = rect.width;
        this.height = rect.height;
        canvas.width = this.width * dpr;
        canvas.height = this.height * dpr;
        canvas.style.width = this.width + 'px';
        canvas.style.height = this.height + 'px';
        this.ctx.scale(dpr, dpr);
    },
    
    computeLayout(accounts, transactions, comm) {
        const ids = new Set(comm.accounts);
        const edges = transactions.filter(t => ids.has(t.from) && ids.has(t.to));
        const n = accounts.length;
        
        // For small communities (<= 15), use circular with larger radius
        // For larger, use force-directed for better spacing
        if (n <= 15) {
            const cx = this.width/2, cy = this.height/2;
            const r = Math.min(this.width, this.height) * 0.45;
            const pos = new Map();
            accounts.forEach((a, i) => {
                const ang = (i/n)*Math.PI*2 - Math.PI/2;
                pos.set(a.id, { x: cx + Math.cos(ang)*r, y: cy + Math.sin(ang)*r });
            });
            this.nodePositions = pos;
            return;
        }
        
        // Force-directed for larger communities - use FULL canvas space
        const cx = this.width/2, cy = this.height/2;
        // Use 85% of the smaller dimension for maximum spread
        const r = Math.min(this.width, this.height) * 0.42;
        
        // Initialize in circle with more spread
        const pos = new Map();
        accounts.forEach((a, i) => {
            const ang = (i/n)*Math.PI*2 - Math.PI/2;
            pos.set(a.id, { x: cx + Math.cos(ang)*r + (Math.random()-0.5)*60, y: cy + Math.sin(ang)*r + (Math.random()-0.5)*60, vx: 0, vy: 0 });
        });
        
        // Build adjacency
        const adj = new Map();
        accounts.forEach(a => adj.set(a.id, []));
        edges.forEach(e => {
            adj.get(e.from).push(e.to);
            adj.get(e.to).push(e.from);
        });
        
        // Run force simulation with MORE iterations and BETTER spacing
        const k = 220; // Increased repulsion
        const targetDist = 120; // Increased target distance
        for (let iter = 0; iter < 180; iter++) { // More iterations
            const alpha = 1 - iter/180;
            
            // Repulsion - stronger for better separation
            accounts.forEach(a => {
                const pa = pos.get(a.id);
                let fx = 0, fy = 0;
                accounts.forEach(b => {
                    if (a.id === b.id) return;
                    const pb = pos.get(b.id);
                    const dx = pa.x - pb.x, dy = pa.y - pb.y;
                    const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                    const force = (k*k)/(dist*dist) * 1.5; // Stronger repulsion
                    fx += (dx/dist) * force;
                    fy += (dy/dist) * force;
                });
                pa.vx += fx * alpha * 0.025;
                pa.vy += fy * alpha * 0.025;
            });
            
            // Attraction - spring to target distance
            edges.forEach(e => {
                const pf = pos.get(e.from), pt = pos.get(e.to);
                if (!pf || !pt) return;
                const dx = pt.x - pf.x, dy = pt.y - pf.y;
                const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                const force = (dist - targetDist) * 0.06;
                const fx = (dx/dist) * force, fy = (dy/dist) * force;
                pf.vx += fx * alpha; pf.vy += fy * alpha;
                pt.vx -= fx * alpha; pt.vy -= fy * alpha;
            });
            
            // Center gravity - MUCH WEAKER to allow spread to edges
            accounts.forEach(a => {
                const pa = pos.get(a.id);
                pa.vx += (cx - pa.x) * 0.0005 * alpha; // 4x weaker
                pa.vy += (cy - pa.y) * 0.0005 * alpha;
                pa.vx *= 0.92; pa.vy *= 0.92; // Damping
                pa.x += pa.vx * alpha;
                pa.y += pa.vy * alpha;
                // Keep within bounds with margin
                const m = 40;
                pa.x = Math.max(m, Math.min(this.width - m, pa.x));
                pa.y = Math.max(m, Math.min(this.height - m, pa.y));
            });
        }
        
        this.nodePositions = pos;
    },
    
    render(accounts, transactions, comm) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        if (!comm || !accounts.length) return;
        
        // Compute layout if not cached
        if (!this.nodePositions.size) {
            this.computeLayout(accounts, transactions, comm);
        }
        
        const ids = new Set(comm.accounts);
        const edges = transactions.filter(t => ids.has(t.from) && ids.has(t.to));
        
        // Draw edges first
        edges.forEach(e => {
            const pf = this.nodePositions.get(e.from);
            const pt = this.nodePositions.get(e.to);
            if (!pf || !pt) return;
            
            ctx.beginPath();
            ctx.moveTo(pf.x, pf.y);
            const mx = (pf.x + pt.x)/2, my = (pf.y + pt.y)/2;
            const dx = pt.x - pf.x, dy = pt.y - pf.y;
            const d = Math.sqrt(dx*dx + dy*dy) || 1;
            const px = -dy/d * 20, py = dx/d * 20;
            ctx.quadraticCurveTo(mx + px, my + py, pt.x, pt.y);
            ctx.strokeStyle = e.suspicious ? 'rgba(248,113,113,0.6)' : 'rgba(255,255,255,0.2)';
            ctx.lineWidth = e.suspicious ? 2.5 : 1.5;
            ctx.stroke();
        });
        
        // Draw nodes
        accounts.forEach((a, i) => {
            const pos = this.nodePositions.get(a.id);
            if (!pos) return;
            
            let fc;
            if (a.risk === 'priority') fc = '#f87171';
            else if (a.risk === 'verification') fc = '#facc15';
            else fc = '#4ade80';
            
            const sz = Math.max(16, Math.min(24, 16 + Math.log(a.degree + 1) * 2.5));
            
            // Outer glow for suspicious
            if (a.flaggedCount > 0) {
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, sz + 6, 0, Math.PI*2);
                ctx.strokeStyle = '#f87171';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, sz, 0, Math.PI*2);
            ctx.fillStyle = fc;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            
            // Label
            ctx.font = '10px JetBrains Mono';
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(a.id, pos.x, pos.y + sz + 16);
        });
    }
};

// ============================================================================
// MAIN APPLICATION
// ============================================================================

const App = {
    section: 'dashboard',
    data: null,
    network: null,
    path: null,
    community: null,
    selectedNode: null,
    hoveredNode: null,
    hoveredComm: null,
    currentPaths: [],
    pathIndex: 0,
    pathStep: 0,
    pathPlaying: false,
    pathSpeed: 3,
    selectedCommunity: null,
    riskWeights: { iforest: 25, patterns: 35, community: 20, path: 20 },
    propDepth: 2,
    propDecay: 0.5,
    hashChain: [],
    toastEl: null,
    
    init() {
        this.data = MockData.generateNetwork();
        this.setupDOM();
        this.bindEvents();
        this.initCharts();
        this.initRenderers();
        this.calcRisk();
        this.renderAll();
        this.toast('TRACEIT initialized');
    },
    
    setupDOM() {
        this.toastEl = document.getElementById('toast-container');
        
        // Populate start account select
        const sel = document.getElementById('start-account');
        const opts = this.data.accounts.filter(a => a.risk !== 'normal' || a.degree > 3);
        sel.innerHTML = '<option value="">Select account</option>' + opts.map(a => `<option value="${a.id}">${a.id} (${a.risk})</option>`).join('');
    },
    
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', e => {
            e.preventDefault();
            this.nav(l.dataset.section);
        }));
        document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
        
        // Network controls
        document.getElementById('layout-select').addEventListener('change', e => this.refreshNetworkLayout(e.target.value));
        document.querySelectorAll('.filter-checkbox input').forEach(cb => cb.addEventListener('change', () => this.renderNetwork()));
        document.getElementById('edge-threshold').addEventListener('input', e => {
            document.getElementById('threshold-value').textContent = '$' + parseInt(e.target.value).toLocaleString();
            this.refreshNetworkLayout(document.getElementById('layout-select').value);
        });
        document.getElementById('time-window').addEventListener('change', () => this.refreshNetworkLayout(document.getElementById('layout-select').value));
        document.getElementById('run-layout').addEventListener('click', () => this.refreshNetworkLayout(document.getElementById('layout-select').value));
        document.getElementById('investigate-btn').addEventListener('click', () => { if (this.selectedNode) { this.nav('path-investigation'); setTimeout(() => { document.getElementById('start-account').value = this.selectedNode.id; this.tracePath(); }, 50); } });
        
        // Network canvas events
        const nc = document.getElementById('network-canvas');
        if (nc) {
            nc.addEventListener('mousemove', e => this.netMouseMove(e));
            nc.addEventListener('click', e => this.netClick(e));
            nc.addEventListener('wheel', e => this.netWheel(e), { passive: false });
            let panning = false, last = {x:0,y:0};
            nc.addEventListener('mousedown', e => { if (e.button === 1 || (e.button===0 && e.altKey)) { panning=true; last={x:e.clientX,y:e.clientY}; nc.style.cursor='grabbing'; } });
            window.addEventListener('mousemove', e => { if (panning) { const dx=(e.clientX-last.x)/this.network.transform.scale, dy=(e.clientY-last.y)/this.network.transform.scale; this.network.transform.x+=dx; this.network.transform.y+=dy; last={x:e.clientX,y:e.clientY}; this.renderNetwork(); } });
            window.addEventListener('mouseup', () => { panning=false; nc.style.cursor=''; });
        }
        
        // Detection modules
        ['mule','layering','circular','rapid','unusual'].forEach(p => {
            const params = { mule:{ratio:'mule-ratio',time:'mule-time',count:'mule-count'}, layering:{len:'layer-length',time:'layer-time',amt:'layer-amount'}, circular:{len:'circular-length',ratio:'circular-ratio',time:'circular-time'}, rapid:{delay:'rapid-delay',vel:'rapid-velocity',burst:'rapid-burst'}, unusual:{deg:'unusual-degree',clique:'unusual-clique',score:'unusual-score'} }[p];
            Object.entries(params).forEach(([k, id]) => {
                const el = document.getElementById(id), val = document.getElementById(id+'-val');
                if (el && val) el.addEventListener('input', () => val.textContent = el.value);
            });
            document.getElementById('run-'+p).addEventListener('click', () => this['run'+p.charAt(0).toUpperCase()+p.slice(1)]());
            document.getElementById('reset-'+p).addEventListener('click', () => { document.getElementById(p+'-results').style.display='none'; });
        });
        
        // Path investigation
        document.getElementById('max-depth').addEventListener('input', e => document.getElementById('max-depth-val').textContent = e.target.value);
        document.getElementById('trace-path').addEventListener('click', () => this.tracePath());
        document.getElementById('clear-path').addEventListener('click', () => this.clearPath());
        document.getElementById('play-animation').addEventListener('click', () => this.playPath());
        document.getElementById('pause-animation').addEventListener('click', () => this.pausePath());
        document.getElementById('step-animation').addEventListener('click', () => this.stepPath());
        
        // Communities
        const rerunComm = document.getElementById('rerun-communities');
        if (rerunComm) rerunComm.addEventListener('click', () => { this.toast('Recomputing...'); setTimeout(() => { this.data = MockData.generateNetwork(); this.renderCommunities(); this.toast('Updated'); }, 800); });
        
        // Risk
        ['iforest','patterns','community','path'].forEach(k => {
            const el = document.getElementById('weight-'+k), val = document.getElementById('weight-'+k+'-val');
            if (el && val) el.addEventListener('input', () => { val.textContent = el.value+'%'; this.riskWeights[k] = parseInt(el.value); });
        });
        const pd = document.getElementById('propagation-depth');
        if (pd) pd.addEventListener('input', e => { const pv = document.getElementById('propagation-depth-val'); if (pv) pv.textContent = e.target.value; this.propDepth = parseInt(e.target.value); });
        const pdec = document.getElementById('propagation-decay');
        if (pdec) pdec.addEventListener('input', e => { const pv = document.getElementById('propagation-decay-val'); if (pv) pv.textContent = e.target.value; this.propDecay = parseFloat(e.target.value); });
        const cr = document.getElementById('calculate-risk');
        if (cr) cr.addEventListener('click', () => this.calcRisk());
        const pr = document.getElementById('propagate-risk');
        if (pr) pr.addEventListener('click', () => this.propagate());
        const rf = document.getElementById('risk-filter');
        if (rf) rf.addEventListener('change', () => this.renderRiskTable());
        const rs = document.getElementById('risk-search');
        if (rs) rs.addEventListener('input', () => this.renderRiskTable());
        
        // Reports
        const gr = document.getElementById('generate-report');
        if (gr) gr.addEventListener('click', () => this.genReport());
        const dr = document.getElementById('download-report');
        if (dr) dr.addEventListener('click', () => this.dlReport());
        const prBtn = document.getElementById('print-report');
        if (prBtn) prBtn.addEventListener('click', () => window.print());
        const ve = document.getElementById('verify-evidence');
        if (ve) ve.addEventListener('click', () => this.verifyEvidence());
        const ch = document.getElementById('copy-hash');
        if (ch) ch.addEventListener('click', () => this.copyHash());
        
        // Modal
        const cm = document.getElementById('close-modal');
        if (cm) cm.addEventListener('click', () => document.getElementById('risk-modal').classList.remove('active'));
        const mb = document.querySelector('.modal-backdrop');
        if (mb) mb.addEventListener('click', () => document.getElementById('risk-modal').classList.remove('active'));
        
        // Window resize
        window.addEventListener('resize', () => this.handleResize());
    },
    
    nav(section) {
        document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.getElementById('section-'+section).classList.add('active');
        document.querySelector('.nav-link[data-section="'+section+'"]').classList.add('active');
        document.getElementById('page-title').textContent = section.charAt(0).toUpperCase() + section.slice(1).replace('-', ' ');
        this.section = section;
        document.getElementById('sidebar').classList.remove('open');
        
        if (section === 'network') this.startNetworkSim();
        if (section === 'path-investigation') {
            this.path.resize(document.getElementById('path-canvas'));
            this.renderPath();
        }
        if (section === 'communities') {
            this.community.resize(document.getElementById('community-canvas'));
            this.renderCommunities();
        }
        if (section === 'risk-assessment') this.renderRiskTable();
        if (section === 'dashboard') this.updateCharts();
    },
    
    handleResize() {
        if (this.section === 'network') { this.network.resize(document.getElementById('network-canvas')); this.renderNetwork(); }
        if (this.section === 'path-investigation') { this.path.resize(document.getElementById('path-canvas')); this.renderPath(); }
        if (this.section === 'communities') { this.community.resize(document.getElementById('community-canvas')); this.renderCommunityViz(); }
    },
    
    // ========================================================================
    // RENDERERS
    // ========================================================================
    
    renderAll() {
        this.renderDashboard();
        this.renderNetwork();
        this.renderPath();
        this.renderCommunities();
        this.renderRiskTable();
    },
    
    // Dashboard
    renderDashboard() {
        const d = this.data;
        document.getElementById('kpi-accounts').textContent = d.accounts.length.toLocaleString();
        document.getElementById('kpi-transactions').textContent = d.transactions.length.toLocaleString();
        document.getElementById('kpi-suspicious-accounts').textContent = d.accounts.filter(a=>a.risk!=='normal').length;
        document.getElementById('kpi-flagged-transactions').textContent = d.transactions.filter(t=>t.suspicious).length;
        document.getElementById('kpi-communities').textContent = d.communities.filter(c=>c.riskLevel!=='normal').length;
        const avg = d.accounts.reduce((s,a)=>s+a.anomalyScore,0)/d.accounts.length;
        document.getElementById('kpi-network-risk').textContent = Math.round(avg*100)+'%';
        
        this.renderAlerts();
        this.updateCharts();
    },
    
    renderAlerts() {
        const d = this.data;
        const txns = d.transactions.filter(t=>t.suspicious).slice(-12);
        document.getElementById('alerts-list').innerHTML = txns.map(t => {
            const f = d.accounts.find(a=>a.id===t.from), to = d.accounts.find(a=>a.id===t.to);
            const sev = t.pattern==='circular'||t.pattern==='layering'?'high':t.pattern==='rapid'?'medium':'low';
            return `<div class="alert-item"><div class="alert-icon" style="background:rgba(255,255,255,0.05)"></div><div class="alert-content"><div class="alert-title">${t.pattern.charAt(0).toUpperCase()+t.pattern.slice(1)} Pattern</div><div class="alert-desc">${t.id}: ${f?.id||t.from} → ${to?.id||t.to} ($${t.amount.toLocaleString(undefined,{maximumFractionDigits:0})})</div><div class="alert-meta"><span>${this.timeAgo(t.timestamp)}</span><span class="alert-severity ${sev}">${sev}</span></div></div></div>`;
        }).join('');
    },
    
    timeAgo(ts) {
        const d = Date.now() - ts, m = Math.floor(d/60000), h = Math.floor(d/3600000), dy = Math.floor(d/86400000);
        return m<1?'Just now':m<60?m+'m ago':h<24?h+'h ago':dy+'d ago';
    },
    
    // Charts
    initCharts() {
        this.updateCharts();
    },
    
    updateCharts() {
        this.drawVolumeChart();
        this.drawRiskChart();
        this.drawTimelineChart();
    },
    
    drawVolumeChart() {
        const cv = document.getElementById('volume-chart'), ctx = cv.getContext('2d');
        const rect = cv.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio||1;
        cv.width = rect.width * dpr; cv.height = rect.height * dpr;
        cv.style.width = rect.width + 'px'; cv.style.height = rect.height + 'px';
        ctx.scale(dpr, dpr);
        
        const labels = [], normal = [], sus = [];
        const now = Date.now();
        for (let i=23;i>=0;i--) {
            const h = new Date(now - i*3600000).getHours();
            labels.push(String(h).padStart(2,'0')+':00');
            normal.push(4000 + Math.random()*3000);
            sus.push(150 + Math.random()*250);
        }
        
        Charts.drawLine(ctx, rect.width, rect.height, labels, [
            { label:'Normal', data:normal, color:'#4ade80', fillColor:'rgba(74,222,128,0.1)', fill:true },
            { label:'Suspicious', data:sus, color:'#f87171', fillColor:'rgba(248,113,113,0.1)', fill:true }
        ]);
    },
    
    drawRiskChart() {
        const cv = document.getElementById('risk-chart'), ctx = cv.getContext('2d');
        const rect = cv.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio||1;
        cv.width = rect.width * dpr; cv.height = rect.height * dpr;
        cv.style.width = rect.width + 'px'; cv.style.height = rect.height + 'px';
        ctx.scale(dpr, dpr);
        
        const d = this.data;
        const n = d.accounts.filter(a=>a.category==='normal').length;
        const v = d.accounts.filter(a=>a.category==='verification').length;
        const p = d.accounts.filter(a=>a.category==='priority').length;
        
        Charts.drawDoughnut(ctx, rect.width, rect.height, ['Normal','Verification','Priority'], [n,v,p], ['#4ade80','#facc15','#f87171']);
    },
    
    drawTimelineChart() {
        const cv = document.getElementById('timeline-chart'), ctx = cv.getContext('2d');
        const rect = cv.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio||1;
        cv.width = rect.width * dpr; cv.height = rect.height * dpr;
        cv.style.width = rect.width + 'px'; cv.style.height = rect.height + 'px';
        ctx.scale(dpr, dpr);
        
        const patterns = ['mule','layering','circular','rapid','unusual'];
        const colors = ['#fff','#a855f7','#f87171','#facc15','#06b6d4'];
        const labels = [], datasets = [];
        const now = Date.now();
        
        for (let i=6;i>=0;i--) {
            const d = new Date(now - i*86400000);
            labels.push(d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}));
        }
        
        patterns.forEach((p,i) => {
            const data = [];
            for (let j=0;j<7;j++) data.push(Math.floor(Math.random()*6) + (p==='mule'?4:0));
            datasets.push({ label:p.charAt(0).toUpperCase()+p.slice(1), data, color:colors[i], hidden:false });
        });
        
        Charts.drawTimeline(ctx, rect.width, rect.height, labels, datasets);
    },
    
    // Network
    initRenderers() {
        this.network = NetworkRenderer;
        this.network.init(document.getElementById('network-canvas'));
        this.path = PathRenderer;
        this.path.init(document.getElementById('path-canvas'));
        this.community = CommunityRenderer;
        this.community.init(document.getElementById('community-canvas'));
    },
    
    startNetworkSim() {
        if (this.network.simulation.running) return;
        this.network.resize(document.getElementById('network-canvas'));
        if (this.network.width === 0 || this.network.height === 0) {
            setTimeout(() => this.startNetworkSim(), 50);
            return;
        }
        const threshold = parseInt(document.getElementById('edge-threshold').value);
        // Use hierarchical as default for better clarity
        const layoutType = document.getElementById('layout-select').value || 'hierarchical';
        if (layoutType === 'hierarchical') {
            this.refreshNetworkLayout('hierarchical');
        } else if (layoutType === 'circular') {
            this.refreshNetworkLayout('circular');
        } else {
            this.network.initForce(this.data.accounts, this.data.transactions, threshold);
            this.networkLoop();
        }
    },
    
    networkLoop() {
        // Update layout transition
        this.network.updateLayoutTransition();
        
        // Update force simulation
        if (this.network.simulation.running) {
            this.network.tickForce(this.data.accounts);
        }
        
        this.renderNetwork();
        
        // Continue loop if simulation running or transition active
        if (this.network.simulation.running || this.network.layoutTransition.active) {
            requestAnimationFrame(() => this.networkLoop());
        }
    },
    
    refreshNetworkLayout(type) {
        const accounts = this.data.accounts, transactions = this.data.transactions;
        const threshold = parseInt(document.getElementById('edge-threshold').value);
        
        if (type === 'force') {
            this.network.initForce(accounts, transactions, threshold);
            this.networkLoop();
        } else {
            // Use animated transition for hierarchical/circular
            this.network.switchLayout(accounts, transactions, type, threshold);
            this.networkLoop();
        }
    },
    
    renderNetwork() {
        const filters = { normal: document.querySelector('.filter-checkbox input[data-risk="normal"]').checked, verification: document.querySelector('.filter-checkbox input[data-risk="verification"]').checked, priority: document.querySelector('.filter-checkbox input[data-risk="priority"]').checked };
        this.network.render(this.data.accounts, this.hoveredNode, this.selectedNode, filters, parseInt(document.getElementById('edge-threshold').value));
        document.getElementById('canvas-overlay').style.display = 'none';
    },
    
    netMouseMove(e) {
        const rect = this.network.ctx.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left - this.network.transform.x) / this.network.transform.scale;
        const y = (e.clientY - rect.top - this.network.transform.y) / this.network.transform.scale;
        this.hoveredNode = this.network.hitTest(this.data.accounts, x, y, { normal: document.querySelector('.filter-checkbox input[data-risk="normal"]').checked, verification: document.querySelector('.filter-checkbox input[data-risk="verification"]').checked, priority: document.querySelector('.filter-checkbox input[data-risk="priority"]').checked });
        this.network.ctx.canvas.style.cursor = this.hoveredNode ? 'pointer' : 'default';
        this.renderNetwork();
    },
    
    netClick(e) {
        const rect = this.network.ctx.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left - this.network.transform.x) / this.network.transform.scale;
        const y = (e.clientY - rect.top - this.network.transform.y) / this.network.transform.scale;
        const filters = { normal: document.querySelector('.filter-checkbox input[data-risk="normal"]').checked, verification: document.querySelector('.filter-checkbox input[data-risk="verification"]').checked, priority: document.querySelector('.filter-checkbox input[data-risk="priority"]').checked };
        const hit = this.network.hitTest(this.data.accounts, x, y, filters);
        if (hit) this.selectNode(hit); else this.deselectNode();
    },
    
    netWheel(e) {
        e.preventDefault();
        const rect = this.network.ctx.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const zoom = e.deltaY > 0 ? 0.9 : 1.1;
        const ns = Math.max(0.3, Math.min(3, this.network.transform.scale * zoom));
        this.network.transform.x = mx - (mx - this.network.transform.x) * (ns / this.network.transform.scale);
        this.network.transform.y = my - (my - this.network.transform.y) * (ns / this.network.transform.scale);
        this.network.transform.scale = ns;
        this.renderNetwork();
    },
    
    selectNode(node) {
        this.selectedNode = node;
        document.getElementById('node-info-panel').style.display = 'block';
        document.getElementById('info-account-id').textContent = node.id;
        const rl = document.getElementById('info-risk-level');
        rl.textContent = node.risk.charAt(0).toUpperCase()+node.risk.slice(1);
        rl.className = 'info-value '+node.risk;
        document.getElementById('info-total-in').textContent = '$'+node.totalIn.toLocaleString(undefined,{maximumFractionDigits:0});
        document.getElementById('info-total-out').textContent = '$'+node.totalOut.toLocaleString(undefined,{maximumFractionDigits:0});
        document.getElementById('info-connections').textContent = node.degree;
        document.getElementById('info-flagged').textContent = node.flaggedCount;
        this.renderNetwork();
    },
    
    deselectNode() {
        this.selectedNode = null;
        document.getElementById('node-info-panel').style.display = 'none';
        this.renderNetwork();
    },
    
    // Detection Modules
    runMule() {
        const mules = this.data.accounts.filter(a=>a.id.startsWith('MULE')).slice(0,12);
        const res = mules.map((a,i)=>({ account:a.id, ratio:(0.8+Math.random()*0.3).toFixed(2), txns:5+Math.floor(Math.random()*5), time:15+Math.floor(Math.random()*60), conf:Math.round(80+Math.random()*15), risk:'priority' }));
        this.showDetection('mule', res, 'Near 1:1 in/out ratios with rapid forwarding indicate coordinated mule activity.');
    },
    
    runLayering() {
        const res = [];
        for(let i=0;i<8;i++){
            const len=4+Math.floor(Math.random()*3);
            const chain=['LAYER-'+String(i*3).padStart(4,'0'),'LAYER-'+String(i*3+1).padStart(4,'0'),'LAYER-'+String(i*3+2).padStart(4,'0'),'LAYER-'+String(i*3+3).padStart(4,'0')].slice(0,len);
            res.push({ chain:chain.join(' → '), len, amt:'$'+(50000+Math.random()*300000).toLocaleString(undefined,{maximumFractionDigits:0}), span:12+Math.floor(Math.random()*36)+'h', cons:Math.round(85+Math.random()*12)+'%', conf:Math.round(88+Math.random()*10), risk:'priority' });
        }
        this.showDetection('layering', res, 'Consistent amounts across rapid sequential hops indicate deliberate obfuscation.');
    },
    
    runCircular() {
        const res = [];
        for(let i=0;i<5;i++){
            const len=3+Math.floor(Math.random()*3);
            const cycle=['RING-'+String(i*3).padStart(4,'0'),'RING-'+String(i*3+1).padStart(4,'0'),'RING-'+String(i*3+2).padStart(4,'0'),'RING-'+String(i*3+3).padStart(4,'0')].slice(0,len);
            res.push({ cycle:cycle.join(' → ')+' → '+cycle[0], len, ratio:(0.9+Math.random()*0.08).toFixed(2), window:24+Math.floor(Math.random()*48)+'h', amt:'$'+(25000+Math.random()*50000).toLocaleString(undefined,{maximumFractionDigits:0}), conf:Math.round(92+Math.random()*6), risk:'priority' });
        }
        this.showDetection('circular', res, 'Funds returning to origin with minor variations is a classic laundering technique.');
    },
    
    runRapid() {
        const rapids = this.data.accounts.filter(a=>a.id.startsWith('RAPID')).slice(0,23);
        const res = rapids.map((a,i)=>({ account:a.id, delay:Math.floor(2+Math.random()*13)+' min', vel:Math.floor(15+Math.random()*30)+'/hr', bursts:3+Math.floor(Math.random()*5), vol:'$'+(10000+Math.random()*50000).toLocaleString(undefined,{maximumFractionDigits:0}), conf:Math.round(75+Math.random()*20), risk:'priority' }));
        this.showDetection('rapid', res, 'Sub-minute forwarding in bursts suggests automated scripts or coordinated mules.');
    },
    
    runUnusual() {
        const res = [
            { structure:'Star Topology', center:'HUB-0042', spokes:47, desc:'Single account connecting to 47 peripheral accounts with no interconnections', conf:88, risk:'priority' },
            { structure:'Dense Clique', members:'CLQ-001 to CLQ-008', size:8, density:'0.93', desc:'8 accounts all interconnected, 56 internal edges', conf:91, risk:'priority' },
            { structure:'Bipartite Flow', left:'GRP-A (12)', right:'GRP-B (12)', edges:144, desc:'Complete bipartite structure, all A→B flows', conf:85, risk:'verification' },
            { structure:'Hub-and-Spoke', center:'CNTRL-0001', spokes:31, desc:'Central controller with timed sequential distributions', conf:82, risk:'priority' },
            { structure:'Ring with Chords', nodes:6, chords:4, desc:'Circular base with cross-connections for redundancy', conf:79, risk:'verification' },
            { structure:'Isolated Component', accounts:15, internalOnly:true, desc:'15 accounts transacting only among themselves', conf:76, risk:'verification' },
            { structure:'Bridge Account', account:'BRDG-0023', betweenness:'0.847', desc:'Single account bridging two disconnected suspicious clusters', conf:90, risk:'priority' }
        ];
        this.showDetection('unusual', res, 'Stars, cliques, and bipartite flows rarely occur organically in legitimate banking.');
    },
    
    showDetection(key, data, explanation) {
        const list = document.getElementById(key+'-list');
        const container = document.getElementById(key+'-results');
        
        if (key === 'layering') {
            list.innerHTML = data.map(r=>`<div class="result-item"><span class="result-account ${r.risk}" style="font-size:0.65rem">${r.chain}</span><span class="result-details">Len: ${r.len} | Amt: ${r.amt} | Span: ${r.span} | Cons: ${r.cons}</span><span class="result-confidence-badge">${r.conf}%</span></div>`).join('');
        } else if (key === 'circular' || key === 'unusual') {
            list.innerHTML = data.map(r=>`<div class="result-item"><span class="result-account ${r.risk}">${r.cycle||r.structure||Object.values(r)[0]}</span><span class="result-details">${Object.entries(r).filter(([k])=>k!=='risk'&&k!=='conf').map(([k,v])=>k+': '+v).join(' | ')}</span><span class="result-confidence-badge">${r.conf}%</span></div>`).join('');
        } else {
            list.innerHTML = data.map(r=>`<div class="result-item"><span class="result-account ${r.risk}">${r.account}</span><span class="result-details">${Object.entries(r).filter(([k])=>k!=='account'&&k!=='risk'&&k!=='conf').map(([k,v])=>k+': '+v).join(' | ')}</span><span class="result-confidence-badge">${r.conf}%</span></div>`).join('');
        }
        
        container.querySelector('.result-explanation p').textContent = explanation;
        container.style.display = 'block';
        container.scrollIntoView({behavior:'smooth',block:'nearest'});
        this.toast(data.length + ' ' + key + ' detections');
    },
    
    // Path Investigation
    tracePath() {
        const start = document.getElementById('start-account').value;
        if (!start) return this.toast('Select an account');
        
        const maxDepth = parseInt(document.getElementById('max-depth').value);
        const dir = document.getElementById('direction').value;
        const tc = document.getElementById('time-constraint').value;
        let tw = null;
        if (tc !== 'none') tw = { '1h':3600000, '24h':86400000 }[tc];
        
        document.getElementById('path-overlay').innerHTML = '<div class="loading-indicator"><div class="spinner"></div><span>Tracing...</span></div>';
        
        setTimeout(() => {
            const result = MockData.findPaths(this.data.accounts, this.data.transactions, start, maxDepth, dir, tw);
            this.currentPaths = result.paths.slice(0,12);
            this.pathIndex = 0;
            this.pathStep = 0;
            
            document.getElementById('path-overlay').style.display = 'none';
            this.renderPathSummary();
            this.renderPath();
            this.renderPathDetails();
            this.toast(this.currentPaths.length + ' paths found' + (result.circularPaths.length ? ', ' + result.circularPaths.length + ' circular' : ''));
        }, 600);
    },
    
    clearPath() {
        this.currentPaths = [];
        this.pathIndex = 0;
        document.getElementById('path-summary').style.display = 'none';
        document.getElementById('path-details').style.display = 'none';
        document.getElementById('path-overlay').style.display = 'flex';
        document.getElementById('path-overlay').innerHTML = '<div class="placeholder-text">Select account and click Trace Path</div>';
        this.renderPath();
    },
    
    renderPathSummary() {
        if (!this.currentPaths.length) return;
        const p = this.currentPaths[this.pathIndex];
        const circ = this.currentPaths.filter(x=>x.circular).length;
        const total = this.currentPaths.reduce((s,x)=>s+x.totalAmount,0);
        const md = Math.max(...this.currentPaths.map(x=>x.length),0);
        
        document.getElementById('path-summary').style.display = 'block';
        document.getElementById('paths-found').textContent = this.currentPaths.length;
        document.getElementById('max-depth-found').textContent = md;
        document.getElementById('circular-found').textContent = circ;
        document.getElementById('total-amount-traced').textContent = '$' + total.toLocaleString(undefined,{maximumFractionDigits:0});
    },
    
    renderPath() {
        if (!this.currentPaths.length) return;
        this.path.resize(document.getElementById('path-canvas'));
        if (this.path.width === 0 || this.path.height === 0) {
            setTimeout(() => this.renderPath(), 50);
            return;
        }
        const p = this.currentPaths[this.pathIndex];
        this.path.render(p, this.pathStep, this.pathPlaying, this.data.accounts);
    },
    
    renderPathDetails() {
        if (!this.currentPaths.length) return;
        const p = this.currentPaths[this.pathIndex];
        document.getElementById('path-details').style.display = 'block';
        document.getElementById('path-steps').innerHTML = p.path.map((st,i)=>{
            if (!st.edge) return '';
            const e = st.edge;
            const acc = this.data.accounts.find(a=>a.id===st.account);
            const rc = acc?.risk||'normal';
            return `<div class="path-step"><span class="step-number">${i+1}</span><span class="step-account ${rc}">${st.account}</span><span class="step-arrow">${e.reverse?'←':'→'}</span><span class="step-account ${rc}">${p.path[i+1]?.account||'END'}</span><span class="step-amount">$${e.amount.toLocaleString(undefined,{maximumFractionDigits:0})}</span><span class="step-time">${new Date(e.timestamp).toLocaleTimeString()}</span>${e.suspicious?'<span class="alert-severity high" style="margin-left:auto">SUSPICIOUS</span>':''}</div>`;
        }).join('');
    },
    
    playPath() {
        if (!this.currentPaths.length) return;
        this.pathPlaying = true;
        this.pathStep = 0;
        const animate = () => {
            if (!this.pathPlaying) return;
            if (this.pathStep >= this.currentPaths[this.pathIndex].path.length) { this.pathPlaying = false; return; }
            this.pathStep++;
            this.renderPath();
            setTimeout(animate, 1000/this.pathSpeed);
        };
        animate();
    },
    
    pausePath() { this.pathPlaying = false; },
    
    stepPath() {
        if (!this.currentPaths.length) return;
        const p = this.currentPaths[this.pathIndex];
        this.pathStep = Math.min(this.pathStep+1, p.path.length-1);
        this.renderPath();
    },
    
    // Communities
    renderCommunities() {
        const d = this.data;
        document.getElementById('community-list').innerHTML = d.communities.map(c=>`<div class="community-item ${this.selectedCommunity?.id===c.id?'active':''}" data-cid="${c.id}"><div class="community-item-header"><span class="community-id">${c.name}</span><span class="community-risk ${c.riskLevel}">${c.riskLevel}</span></div><div class="community-stats"><span>${c.size} accounts</span><span>${c.suspiciousCount} suspicious</span><span>Q: ${c.modularity.toFixed(2)}</span></div></div>`).join('');
        
        document.querySelectorAll('.community-item').forEach(el => el.addEventListener('click', () => this.selectCommunity(parseInt(el.dataset.cid))));
        
        if (this.selectedCommunity) this.renderCommunityDetail();
    },
    
    selectCommunity(id) {
        this.selectedCommunity = this.data.communities.find(c=>c.id===id);
        document.querySelectorAll('.community-item').forEach(el=>el.classList.toggle('active',parseInt(el.dataset.cid)===id));
        this.renderCommunityDetail();
        this.renderCommunityViz();
        document.getElementById('community-overlay').style.display = 'none';
    },
    
    renderCommunityDetail() {
        const c = this.selectedCommunity;
        const accs = this.data.accounts.filter(a=>c.accounts.includes(a.id));
        
        document.getElementById('community-meta').innerHTML = `<span>${c.size} accounts</span><span>${c.suspiciousCount} suspicious</span><span>Risk: ${c.riskLevel}</span><span>Q: ${c.modularity.toFixed(2)}</span>`;
        
        document.getElementById('members-tbody').innerHTML = accs.map(a=>`<tr><td class="account-id">${a.id}</td><td><span class="risk-badge ${a.risk}">${a.risk}</span></td><td>${a.inDegree}</td><td>${a.outDegree}</td><td>$${a.totalIn.toLocaleString(undefined,{maximumFractionDigits:0})}</td><td><div class="flags">${[...new Set(a.patterns)].map(p=>`<span class="flag">${p}</span>`).join('')||'<span class="flag" style="color:#555">-</span>'}</div></td></tr>`).join('');
    },
    
    renderCommunityViz() {
        if (!this.selectedCommunity) return;
        const accs = this.data.accounts.filter(a=>this.selectedCommunity.accounts.includes(a.id));
        this.community.render(accs, this.data.transactions, this.selectedCommunity);
    },
    
    // Risk Assessment
    calcRisk() {
        const total = Object.values(this.riskWeights).reduce((a,b)=>a+b,0);
        Object.keys(this.riskWeights).forEach(k=>{ this.riskWeights[k] = this.riskWeights[k]/total*100; const el=document.getElementById('weight-'+k), v=document.getElementById('weight-'+k+'-val'); if(el)el.value=Math.round(this.riskWeights[k]); if(v)v.textContent=Math.round(this.riskWeights[k])+'%'; });
        MockData.calcRisk(this.data.accounts, this.riskWeights, this.data.communities);
        this.renderRiskTable();
        this.toast('Risk scores calculated');
    },
    
    propagate() {
        MockData.propagate(this.data.accounts, this.data.transactions, this.propDepth, this.propDecay);
        this.renderRiskTable();
        this.toast('Propagated ' + this.propDepth + ' hops');
    },
    
    renderRiskTable() {
        const filter = document.getElementById('risk-filter').value;
        const search = document.getElementById('risk-search').value.toLowerCase();
        
        let accs = [...this.data.accounts].sort((a,b)=>(b.propagatedScore||b.riskScore)-(a.propagatedScore||a.riskScore));
        if (filter!=='all') accs = accs.filter(a=>(a.propagatedCategory||a.category)===filter);
        if (search) accs = accs.filter(a=>a.id.toLowerCase().includes(search));
        
        document.getElementById('risk-tbody').innerHTML = accs.slice(0,100).map(a=>{
            const sc = a.propagatedScore??a.riskScore;
            const cat = a.propagatedCategory??a.category;
            const inc = a.riskIncrease>0;
            return `<tr data-id="${a.id}"><td class="account-id">${a.id}</td><td class="risk-score ${cat}">${sc}</td><td><span class="risk-category ${cat}">${cat}</span></td><td>${(a.anomalyScore*100).toFixed(1)}%</td><td>${a.patternScore}</td><td>${a.communityScore}</td><td>${a.pathScore}</td><td>${inc?'↑+'+a.riskIncrease:'—'}</td><td class="risk-factor" title="${this.getFactors(a).join(', ')}">${this.getFactors(a).slice(0,2).join(', ')}</td></tr>`;
        }).join('');
        
        document.querySelectorAll('#risk-tbody tr').forEach(tr=>tr.addEventListener('click',e=>{ if(e.target.tagName!=='BUTTON') this.showRiskExplanation(tr.dataset.id); }));
    },
    
    getFactors(a) {
        const f = [];
        if (a.anomalyScore>0.7) f.push('High ML anomaly');
        if (a.patternScore>50) f.push('Pattern matches');
        if (a.communityScore>50) f.push('Risky community');
        if (a.pathScore>30) f.push('Suspicious paths');
        if (a.riskIncrease>10) f.push('Propagation boost');
        return f.length?f:['Low risk'];
    },
    
    showRiskExplanation(id) {
        const a = this.data.accounts.find(x=>x.id===id);
        if (!a) return;
        
        const sc = a.propagatedScore??a.riskScore;
        const cat = a.propagatedCategory??a.category;
        const inc = a.riskIncrease>0;
        
        document.getElementById('modal-body').innerHTML = `
            <div class="explanation-header"><h4>${a.id}</h4><span class="risk-category ${cat}" style="font-size:0.8rem">${cat} (${sc})</span></div>
            <div class="explanation-content">
                <div class="explanation-row"><span class="explanation-label">Isolation Forest</span><div class="explanation-bar"><div class="explanation-fill iforest" style="width:${a.anomalyScore*100}%"></div></div><span class="explanation-value">${(a.anomalyScore*100).toFixed(1)}%</span></div>
                <div class="explanation-row"><span class="explanation-label">Patterns</span><div class="explanation-bar"><div class="explanation-fill patterns" style="width:${a.patternScore}%"></div></div><span class="explanation-value">${a.patternScore}</span></div>
                <div class="explanation-row"><span class="explanation-label">Community</span><div class="explanation-bar"><div class="explanation-fill community" style="width:${a.communityScore}%"></div></div><span class="explanation-value">${a.communityScore}</span></div>
                <div class="explanation-row"><span class="explanation-label">Path</span><div class="explanation-bar"><div class="explanation-fill path" style="width:${a.pathScore}%"></div></div><span class="explanation-value">${a.pathScore}</span></div>
                ${inc?`<div class="explanation-row"><span class="explanation-label">Propagation</span><div class="explanation-bar"><div class="explanation-fill propagated" style="width:${Math.min(100,a.riskIncrease*5)}%"></div></div><span class="explanation-value">+${a.riskIncrease}</span></div>`:''}
            </div>
            <div class="explanation-factors"><strong>Factors:</strong><ul>${this.getFactors(a).map(f=>`<li>${f}</li>`).join('')}</ul></div>
            <div class="explanation-patterns"><strong>Patterns:</strong><div>${[...new Set(a.patterns)].map(p=>`<span class="risk-category ${['mule','layering','circular','rapid'].includes(p)?'priority':'verification'}">${p}</span>`).join('')||'<span style="color:#555">None</span>'}</div></div>
        `;
        document.getElementById('risk-modal').classList.add('active');
    },
    
    // Reports
    genReport() {
        const title = document.getElementById('report-title').value;
        const inv = document.getElementById('report-investigator').value;
        const d = this.data;
        const sa = d.accounts.filter(a=>a.risk!=='normal');
        const st = d.transactions.filter(t=>t.suspicious);
        
        const hash = MockData.simpleHash(JSON.stringify({title,inv,ts:Date.now()}));
        const prev = this.hashChain[this.hashChain.length-1] || '0'.repeat(64);
        this.hashChain.push(hash);
        
        let html = `<div class="generated-report"><div class="report-header"><h1 class="report-title">${title}</h1><div class="report-meta"><span>Investigator: ${inv}</span><span>${new Date().toLocaleString()}</span></div></div>`;
        
        html += `<div class="report-section"><h3>Executive Summary</h3><div class="kpi-row"><div class="kpi-item"><div class="value">${d.accounts.length}</div><div class="label">Accounts</div></div><div class="kpi-item"><div class="value">${d.transactions.length}</div><div class="label">Transactions</div></div><div class="kpi-item"><div class="value">${sa.length}</div><div class="label">Suspicious</div></div><div class="kpi-item"><div class="value">${st.length}</div><div class="label">Flagged</div></div><div class="kpi-item"><div class="value">${d.communities.filter(c=>c.riskLevel!=='normal').length}</div><div class="label">Bad Communities</div></div><div class="kpi-item"><div class="value">${d.accounts.filter(a=>a.category==='priority').length}</div><div class="label">Priority</div></div></div></div>`;
        
        const pc = {};
        st.forEach(t=>pc[t.pattern]=(pc[t.pattern]||0)+1);
        html += `<div class="report-section"><h3>Pattern Detections</h3><table><thead><tr><th>Pattern</th><th>Count</th><th>Accounts</th><th>Volume</th></tr></thead><tbody>${Object.entries(pc).map(([p,c])=>`<tr><td>${p.charAt(0).toUpperCase()+p.slice(1)}</td><td>${c}</td><td>${d.accounts.filter(a=>a.patterns.includes(p)).length}</td><td>$${d.transactions.filter(t=>t.pattern===p).reduce((s,t)=>s+t.amount,0).toLocaleString()}</td></tr>`).join('')}</tbody></table></div>`;
        
        html += `<div class="report-section"><h3>Top Risks</h3><table><thead><tr><th>Account</th><th>Score</th><th>Category</th><th>IF</th><th>Patterns</th><th>Community</th><th>Path</th></tr></thead><tbody>${d.accounts.filter(a=>a.category==='priority').slice(0,10).map(a=>`<tr><td class="account-id">${a.id}</td><td class="risk-score priority">${a.riskScore}</td><td><span class="risk-category priority">Priority</span></td><td>${(a.anomalyScore*100).toFixed(1)}%</td><td>${a.patternScore}</td><td>${a.communityScore}</td><td>${a.pathScore}</td></tr>`).join('')}</tbody></table></div>`;
        
        html += `<div class="report-section"><h3>Evidence Verification</h3><div class="evidence-section"><h4>Report Hash</h4><code>${hash}</code><h4>Previous Hash</h4><code>${prev}</code><h4>Audit Trail</h4><div class="audit-trail">${this.hashChain.map((h,i)=>`<div class="audit-entry"><span class="entry-action">Report ${i+1}</span><span class="entry-hash">${h.substring(0,16)}...${h.substring(48)}</span><span class="entry-time">${new Date().toISOString()}</span></div>`).join('')}</div></div></div>`;
        
        html += '</div>';
        
        document.getElementById('preview-content').innerHTML = html;
        document.getElementById('download-report').style.display = 'inline-flex';
        document.getElementById('verify-evidence').style.display = 'inline-flex';
        
        document.getElementById('report-hash').textContent = hash;
        document.getElementById('prev-hash').textContent = prev;
        document.getElementById('audit-trail').innerHTML = this.hashChain.map((h,i)=>`<div class="audit-entry"><span class="entry-action">Report ${i+1}</span><span class="entry-hash">${h.substring(0,16)}...${h.substring(48)}</span><span class="entry-time">${new Date().toISOString()}</span></div>`).join('');
        
        this.toast('Report generated');
    },
    
    dlReport() {
        const c = document.getElementById('preview-content').innerHTML;
        const full = `<!DOCTYPE html><html><head><title>TRACEIT Report</title><style>body{font-family:Inter,sans-serif;padding:40px;background:#fff;color:#000}.generated-report{max-width:900px;margin:0 auto}.report-header{text-align:center;border-bottom:2px solid #e5e5e5;padding-bottom:24px;margin-bottom:32px}.report-title{font-size:1.5rem;margin-bottom:12px}.report-meta{color:#666;font-size:0.875rem}.report-section{margin-bottom:40px}.report-section h3{color:#000;border-bottom:1px solid #e5e5e5;padding-bottom:8px}.kpi-row{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:16px 0}.kpi-item{border:1px solid #e5e5e5;border-radius:8px;padding:16px;text-align:center}.kpi-item .value{font-size:1.5rem;font-weight:700;font-family:JetBrains Mono,monospace}.kpi-item .label{font-size:0.7rem;color:#999;text-transform:uppercase;letter-spacing:0.05em;margin-top:6px}table{width:100%;border-collapse:collapse;font-size:0.8rem}th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #e5e5e5}th{background:#f5f5f5;font-weight:600;color:#333}code{background:#f5f5f5;padding:2px 6px;border-radius:4px;font-family:JetBrains Mono,monospace}.audit-entry{display:flex;gap:12px;padding:4px 0;font-family:JetBrains Mono,monospace;font-size:0.7rem;color:#666}</style></head><body>${c}</body></html>`;
        const blob = new Blob([full], {type:'text/html'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href=url; a.download='traceit-report-'+Date.now()+'.html'; a.click(); URL.revokeObjectURL(url);
        this.toast('Downloaded');
    },
    
    verifyEvidence() {
        const h = document.getElementById('report-hash').textContent;
        if (h==='-') return this.toast('Generate report first','warning');
        this.toast('Chain verified: ' + this.hashChain.length + ' records');
    },
    
    copyHash() {
        const h = document.getElementById('report-hash').textContent;
        if (h==='-') return;
        navigator.clipboard.writeText(h).then(()=>this.toast('Hash copied'));
    },
    
    // Toast
    toast(msg, type='info') {
        const t = document.createElement('div');
        t.className = 'toast ' + type;
        const icons = { success:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>', error:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', warning:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>', info:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/></svg>' };
        t.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${msg}</span><button class="toast-close">&times;</button>`;
        t.querySelector('.toast-close').addEventListener('click',()=>t.remove());
        this.toastEl.appendChild(t);
        setTimeout(()=>{ t.style.animation='slideIn 0.3s reverse'; setTimeout(()=>t.remove(),300); }, 4000);
    }
};

document.addEventListener('DOMContentLoaded', () => { App.init(); window.App = App; });