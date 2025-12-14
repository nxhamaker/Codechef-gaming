import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const BossFightGame = () => {
  const mountRef = useRef(null);
  const [gameState, setGameState] = useState('playing');
  const [playerHealth, setPlayerHealth] = useState(100);
  const [bossHealth, setBossHealth] = useState(500);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 12, 25);
    camera.lookAt(0, 2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0x404060, 0.4);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(10, 20, 10);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const arenaGeo = new THREE.CylinderGeometry(18, 18, 1, 64);
    const arenaMat = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.9 });
    const arena = new THREE.Mesh(arenaGeo, arenaMat);
    arena.position.y = -0.5;
    arena.receiveShadow = true;
    scene.add(arena);

    const playerGroup = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1, 1.8, 0.8);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4a6fa5, roughness: 0.4, metalness: 0.8 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.2;
    body.castShadow = true;
    playerGroup.add(body);

    const headGeo = new THREE.SphereGeometry(0.4, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ color: 0x5a7fb5, roughness: 0.3, metalness: 0.9 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 2.3;
    head.castShadow = true;
    playerGroup.add(head);

    const visorGeo = new THREE.BoxGeometry(0.6, 0.15, 0.42);
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff, emissiveIntensity: 0.5 });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 2.3, 0.3);
    playerGroup.add(visor);

    const shieldGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.1, 6);
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x6a8fc5, roughness: 0.5, metalness: 0.7 });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.7, 1.2, 0.3);
    playerGroup.add(shield);

    playerGroup.position.set(0, 0, 12);
    scene.add(playerGroup);

    const bossGroup = new THREE.Group();
    const bossBodyGeo = new THREE.SphereGeometry(2.5, 32, 32);
    const bossMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.4, metalness: 0.6, emissive: 0x330000, emissiveIntensity: 0.3 });
    const bossBody = new THREE.Mesh(bossBodyGeo, bossMat);
    bossBody.castShadow = true;
    bossGroup.add(bossBody);

    const eyeGeo = new THREE.SphereGeometry(0.4, 16, 16);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 2 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.8, 1, 3.5);
    bossGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.8, 1, 3.5);
    bossGroup.add(rightEye);

    const wingGeo = new THREE.ConeGeometry(1.5, 3, 3);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x4a0000, roughness: 0.7, side: THREE.DoubleSide });
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.rotation.z = Math.PI / 2;
    leftWing.position.set(-3, 1, 0);
    bossGroup.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.rotation.z = -Math.PI / 2;
    rightWing.position.set(3, 1, 0);
    bossGroup.add(rightWing);

    bossGroup.position.set(0, 5, -10);
    scene.add(bossGroup);

    const game = {
      player: { mesh: playerGroup, body, shield, speed: 0.15, health: 100, shootCooldown: 0, isDodging: false, dodgeCooldown: 0, isBlocking: false },
      boss: { mesh: bossGroup, body: bossBody, eyes: [leftEye, rightEye], wings: [leftWing, rightWing], health: 500, phase: 1, attackTimer: 0, attackCooldown: 1200, isAttacking: false, targetX: 0, targetZ: -10, moveTimer: 0, burstTimer: 0 },
      projectiles: [],
      bossProjectiles: [],
      explosions: [],
      keys: {},
      time: 0,
      gameOver: false
    };

    const onKeyDown = (e) => {
      const key = e.key.toLowerCase();
      game.keys[key] = true;
      
      if (e.key === ' ') {
        e.preventDefault();
        if (!game.player.isDodging && game.player.dodgeCooldown <= 0) {
          game.player.isDodging = true;
          game.player.dodgeCooldown = 1500;
          setTimeout(() => { game.player.isDodging = false; }, 400);
        }
      }
      if (key === 'shift') {
        e.preventDefault();
        game.player.isBlocking = true;
      }
    };

    const onKeyUp = (e) => {
      const key = e.key.toLowerCase();
      game.keys[key] = false;
      if (key === 'shift') game.player.isBlocking = false;
    };

    const onMouseDown = () => {
      if (game.player.shootCooldown <= 0) {
        const projGeo = new THREE.SphereGeometry(0.3, 16, 16);
        const projMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff, emissiveIntensity: 2 });
        const proj = new THREE.Mesh(projGeo, projMat);
        proj.position.copy(playerGroup.position);
        proj.position.y = 1.5;
        const dir = new THREE.Vector3(bossGroup.position.x - playerGroup.position.x, bossGroup.position.y - playerGroup.position.y, bossGroup.position.z - playerGroup.position.z).normalize();
        scene.add(proj);
        game.projectiles.push({ mesh: proj, velocity: dir.multiplyScalar(0.6) });
        game.player.shootCooldown = 500;
      }
    };

    const bossShoot = () => {
      const count = game.boss.phase === 1 ? 5 : game.boss.phase === 2 ? 8 : 12;
      const targetPlayer = game.boss.phase >= 2;
      
      for (let i = 0; i < count; i++) {
        const projGeo = new THREE.SphereGeometry(0.4, 12, 12);
        const projMat = new THREE.MeshStandardMaterial({ color: 0xff4400, emissive: 0xff2200, emissiveIntensity: 2 });
        const proj = new THREE.Mesh(projGeo, projMat);
        proj.position.copy(bossGroup.position);
        
        let dir;
        if (targetPlayer && i % 3 !== 0) {
          // Most projectiles aim at player with prediction
          const leadTime = 0.5;
          const predictedX = playerGroup.position.x + (game.keys['d'] ? 3 : game.keys['a'] ? -3 : 0);
          const predictedZ = playerGroup.position.z + (game.keys['s'] ? 3 : game.keys['w'] ? -3 : 0);
          dir = new THREE.Vector3(
            predictedX - bossGroup.position.x,
            playerGroup.position.y - bossGroup.position.y + 1,
            predictedZ - bossGroup.position.z
          ).normalize();
        } else {
          // Spiral pattern
          const angle = (Math.PI * 2 / count) * i + game.time * 0.002;
          dir = new THREE.Vector3(Math.cos(angle), -0.3, Math.sin(angle)).normalize();
        }
        
        scene.add(proj);
        game.bossProjectiles.push({ mesh: proj, velocity: dir.multiplyScalar(0.3), lifetime: 0 });
      }
    };
    
    const bossRapidFire = () => {
      // Shoots 3 projectiles directly at player in quick succession
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          const projGeo = new THREE.SphereGeometry(0.35, 12, 12);
          const projMat = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff4400, emissiveIntensity: 2.5 });
          const proj = new THREE.Mesh(projGeo, projMat);
          proj.position.copy(bossGroup.position);
          
          const dir = new THREE.Vector3(
            playerGroup.position.x - bossGroup.position.x,
            playerGroup.position.y - bossGroup.position.y + 1,
            playerGroup.position.z - bossGroup.position.z
          ).normalize();
          
          scene.add(proj);
          game.bossProjectiles.push({ mesh: proj, velocity: dir.multiplyScalar(0.4), lifetime: 0 });
        }, i * 150);
      }
    };

    const createExplosion = (pos, color) => {
      for (let i = 0; i < 8; i++) {
        const partGeo = new THREE.SphereGeometry(0.2, 8, 8);
        const partMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2, transparent: true, opacity: 1 });
        const part = new THREE.Mesh(partGeo, partMat);
        part.position.copy(pos);
        const angle = (Math.PI * 2 / 8) * i;
        const vel = new THREE.Vector3(Math.cos(angle) * 0.2, Math.random() * 0.2, Math.sin(angle) * 0.2);
        scene.add(part);
        game.explosions.push({ mesh: part, velocity: vel, lifetime: 0, material: partMat });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);

    const animate = () => {
      if (game.gameOver) return;
      game.time += 16;

      const moveDir = new THREE.Vector3();
      if (game.keys['w']) moveDir.z -= 1;
      if (game.keys['s']) moveDir.z += 1;
      if (game.keys['a']) moveDir.x -= 1;
      if (game.keys['d']) moveDir.x += 1;

      if (moveDir.length() > 0) {
        moveDir.normalize();
        const spd = game.player.isBlocking ? game.player.speed * 0.5 : game.player.speed;
        playerGroup.position.x += moveDir.x * spd;
        playerGroup.position.z += moveDir.z * spd;
        
        const dist = Math.sqrt(playerGroup.position.x ** 2 + playerGroup.position.z ** 2);
        if (dist > 16) {
          const ang = Math.atan2(playerGroup.position.z, playerGroup.position.x);
          playerGroup.position.x = Math.cos(ang) * 16;
          playerGroup.position.z = Math.sin(ang) * 16;
        }
        
        // Walking animation
        body.position.y = 1.2 + Math.sin(game.time * 0.01) * 0.1;
      }

      const angToTarget = Math.atan2(bossGroup.position.x - playerGroup.position.x, bossGroup.position.z - playerGroup.position.z);
      playerGroup.rotation.y = angToTarget;

      if (game.player.isBlocking) {
        shield.position.z = 0.6;
        shield.scale.set(1.2, 1.2, 1.2);
      } else {
        shield.position.z = 0.3;
        shield.scale.set(1, 1, 1);
      }

      if (game.player.shootCooldown > 0) game.player.shootCooldown -= 16;
      if (game.player.dodgeCooldown > 0) game.player.dodgeCooldown -= 16;

      game.boss.attackTimer += 16;
      game.boss.burstTimer += 16;
      
      // Boss movement - aggressive pursuit and circling
      game.boss.moveTimer += 0.003 * (game.boss.phase === 1 ? 1.2 : game.boss.phase === 2 ? 2 : 3);
      
      // Mix of circling and chasing player
      const chaseWeight = game.boss.phase === 3 ? 0.4 : 0.2;
      const radius = 11;
      const circleX = Math.cos(game.boss.moveTimer) * radius;
      const circleZ = Math.sin(game.boss.moveTimer) * radius;
      
      const chaseX = playerGroup.position.x;
      const chaseZ = playerGroup.position.z;
      
      game.boss.targetX = circleX * (1 - chaseWeight) + chaseX * chaseWeight;
      game.boss.targetZ = circleZ * (1 - chaseWeight) + chaseZ * chaseWeight;
      
      // Smooth movement towards target
      bossGroup.position.x += (game.boss.targetX - bossGroup.position.x) * 0.08;
      bossGroup.position.z += (game.boss.targetZ - bossGroup.position.z) * 0.08;
      
      // Floating animation - more aggressive
      bossGroup.position.y = 5 + Math.sin(game.time * 0.002) * 1.2;
      
      // Look at player
      const lookAngle = Math.atan2(
        playerGroup.position.x - bossGroup.position.x,
        playerGroup.position.z - bossGroup.position.z
      );
      bossGroup.rotation.y = lookAngle;

      const wingFlap = Math.sin(game.time * 0.005) * 0.4;
      leftWing.rotation.z = Math.PI / 2 + wingFlap;
      rightWing.rotation.z = -Math.PI / 2 - wingFlap;

      if (game.boss.attackTimer >= game.boss.attackCooldown && !game.boss.isAttacking) {
        game.boss.isAttacking = true;
        bossShoot();
        game.boss.attackTimer = 0;
        setTimeout(() => { game.boss.isAttacking = false; }, 500);
      }
      
      // Rapid fire burst attack every 3 seconds in phase 2+
      if (game.boss.phase >= 2 && game.boss.burstTimer >= 3000) {
        bossRapidFire();
        game.boss.burstTimer = 0;
      }

      for (let i = game.projectiles.length - 1; i >= 0; i--) {
        const p = game.projectiles[i];
        p.mesh.position.add(p.velocity);
        if (p.mesh.position.distanceTo(bossGroup.position) < 3.5) {
          scene.remove(p.mesh);
          game.projectiles.splice(i, 1);
          game.boss.health -= 20;
          setBossHealth(Math.max(0, game.boss.health));
          createExplosion(p.mesh.position, 0x00ffff);
          
          if (game.boss.health <= 300 && game.boss.phase === 1) {
            game.boss.phase = 2;
            game.boss.attackCooldown = 900;
            bossMat.color.setHex(0xaa0000);
          } else if (game.boss.health <= 150 && game.boss.phase === 2) {
            game.boss.phase = 3;
            game.boss.attackCooldown = 700;
            bossMat.color.setHex(0xcc0000);
          }
          
          if (game.boss.health <= 0) {
            game.gameOver = true;
            setGameState('win');
          }
          continue;
        }
        if (p.mesh.position.length() > 40) {
          scene.remove(p.mesh);
          game.projectiles.splice(i, 1);
        }
      }

      for (let i = game.bossProjectiles.length - 1; i >= 0; i--) {
        const p = game.bossProjectiles[i];
        p.mesh.position.add(p.velocity);
        p.lifetime += 16;
        if (p.mesh.position.distanceTo(playerGroup.position) < 1.5) {
          if (game.player.isBlocking && !game.player.isDodging) {
            game.player.health -= 10;
            setPlayerHealth(Math.max(0, game.player.health));
            createExplosion(p.mesh.position, 0xffaa00);
          } else if (!game.player.isDodging) {
            game.player.health -= 25;
            setPlayerHealth(Math.max(0, game.player.health));
            createExplosion(p.mesh.position, 0xff0000);
          } else {
            createExplosion(p.mesh.position, 0x00ff00);
          }
          scene.remove(p.mesh);
          game.bossProjectiles.splice(i, 1);
          if (game.player.health <= 0) {
            game.gameOver = true;
            setGameState('lose');
          }
          continue;
        }
        if (p.mesh.position.y < -1 || p.lifetime > 15000) {
          scene.remove(p.mesh);
          game.bossProjectiles.splice(i, 1);
        }
      }

      for (let i = game.explosions.length - 1; i >= 0; i--) {
        const e = game.explosions[i];
        e.mesh.position.add(e.velocity);
        e.velocity.y -= 0.01;
        e.lifetime += 16;
        e.material.opacity = 1 - (e.lifetime / 1000);
        if (e.lifetime > 1000) {
          scene.remove(e.mesh);
          game.explosions.splice(i, 1);
        }
      }

      if (game.player.isDodging) {
        bodyMat.opacity = 0.4;
        bodyMat.transparent = true;
        visorMat.opacity = 0.4;
        visorMat.transparent = true;
      } else {
        bodyMat.opacity = 1;
        visorMat.opacity = 1;
      }

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && renderer.domElement && mountRef.current.contains(renderer.domElement)) {
        mountRef.current.removeChild(renderer.domElement);
      }
      game.gameOver = true;
    };
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', top: 20, left: 20, color: 'white', fontFamily: 'monospace', fontSize: '18px', textShadow: '2px 2px 4px rgba(0,0,0,0.8)', zIndex: 1000 }}>
        <div style={{ marginBottom: 10 }}>
          <div style={{ color: '#00ffff', marginBottom: 5 }}>PLAYER HEALTH</div>
          <div style={{ width: 200, height: 20, background: 'rgba(0,0,0,0.5)', border: '2px solid #00ffff', position: 'relative' }}>
            <div style={{ width: `${playerHealth}%`, height: '100%', background: 'linear-gradient(90deg, #00ffff, #0088ff)', transition: 'width 0.3s' }} />
          </div>
        </div>
        <div>
          <div style={{ color: '#ff4400', marginBottom: 5 }}>BOSS HEALTH</div>
          <div style={{ width: 300, height: 25, background: 'rgba(0,0,0,0.5)', border: '2px solid #ff4400', position: 'relative' }}>
            <div style={{ width: `${(bossHealth / 500) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #ff4400, #cc0000)', transition: 'width 0.3s' }} />
          </div>
          <div style={{ fontSize: '12px', marginTop: 5, color: '#ffaa00' }}>Phase: {bossHealth > 300 ? '1' : bossHealth > 150 ? '2' : '3'}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', bottom: 20, right: 20, color: 'white', fontFamily: 'monospace', fontSize: '14px', textShadow: '2px 2px 4px rgba(0,0,0,0.8)', background: 'rgba(0,0,0,0.5)', padding: '15px', borderRadius: '5px', border: '1px solid rgba(255,255,255,0.2)' }}>
        <div><strong>CONTROLS:</strong></div>
        <div>WASD - Move</div>
        <div>Click - Attack</div>
        <div>Space - Dodge Roll</div>
        <div>Shift - Block</div>
      </div>
      {gameState !== 'playing' && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
          <div style={{ fontSize: '72px', fontFamily: 'monospace', fontWeight: 'bold', color: gameState === 'win' ? '#00ff00' : '#ff0000', textShadow: '4px 4px 8px rgba(0,0,0,0.8)', marginBottom: 30 }}>
            {gameState === 'win' ? 'VICTORY!' : 'DEFEATED'}
          </div>
          <button onClick={() => window.location.reload()} style={{ fontSize: '24px', fontFamily: 'monospace', padding: '15px 40px', background: 'linear-gradient(90deg, #ff00ff, #00ffff)', border: 'none', color: 'white', cursor: 'pointer', borderRadius: '5px', fontWeight: 'bold', textShadow: '2px 2px 4px rgba(0,0,0,0.8)', boxShadow: '0 4px 15px rgba(255,0,255,0.5)' }}>
            RESTART
          </button>
        </div>
      )}
    </div>
  );
};

export default BossFightGame;