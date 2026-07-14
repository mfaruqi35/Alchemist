import Phaser from 'phaser';

export default class WastafelScene extends Phaser.Scene {
  private escKeyHandler!: (event: KeyboardEvent) => void;
  private currentStep: number = 1; // 1: Basahi, 2: Sabun, 3: Gosok, 4: Bilas, 5: Selesai
  private scrubProgress: number = 0;
  private isWaterRunning: boolean = false;
  private hasSoap: boolean = false;
  private lastScrubTime: number = 0;

  private statusBox!: Phaser.GameObjects.Rectangle;
  private statusText!: Phaser.GameObjects.Text;
  private notifText!: Phaser.GameObjects.Text;
  private notifBox!: Phaser.GameObjects.Rectangle;

  private stepButtons: Array<{
    box: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
    step: number;
  }> = [];

  private waterGraphics!: Phaser.GameObjects.Graphics;
  private bubblesGroup!: Phaser.GameObjects.Group;
  private progressBarBg!: Phaser.GameObjects.Rectangle;
  private progressBarFill!: Phaser.GameObjects.Rectangle;
  private progressText!: Phaser.GameObjects.Text;
  private sinkInteractiveZone!: Phaser.GameObjects.Zone;
  private instructionText!: Phaser.GameObjects.Text;

  private waterAnimPhase: number = 0;

  constructor() {
    super('WastafelScene');
  }

  preload(): void {
    this.load.image('scene_background_wastafel', '/images/wastafelWorkspace.webp');
  }

  create(): void {
    // Reset state & array setiap kali scene dibuka agar bisa dicuci tangan berkali-kali tanpa error
    this.stepButtons = [];
    this.currentStep = 1;
    this.scrubProgress = 0;
    this.isWaterRunning = false;
    this.hasSoap = false;
    this.lastScrubTime = 0;

    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    if (this.registry.get('hasWashedHands') === undefined) {
      this.registry.set('hasWashedHands', false);
    }

    // Background Image & Dark Backdrop
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0, 0);
    const bg = this.add.image(centerX, centerY, 'scene_background_wastafel');
    const scaleX = width / bg.width;
    const scaleY = height / bg.height;
    bg.setScale(Math.max(scaleX, scaleY));

    // Judul & Deskripsi
    this.add.text(centerX, 50, 'WASTAFEL PENCUCIAN TANGAN & STERILISASI', {
      fontFamily: 'Arial',
      fontSize: '30px',
      color: '#60a5fa',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(centerX, 90, 'Prosedur Keselamatan Wajib: Cuci tangan untuk menghilangkan residu dan kontaminan kimiawi.', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#cbd5e1',
    }).setOrigin(0.5);

    // PANEL UTAMA (SINK DISPLAY CARD)
    const panelW = 720;
    const panelH = 460;
    const sinkY = centerY - 40;
    this.add.rectangle(centerX, sinkY, panelW, panelH, 0x0f172a, 0.95)
      .setStrokeStyle(3, 0x06b6d4);

    this.add.text(centerX, sinkY - 200, 'AREA WASTAFEL & PENCUCIAN', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#22d3ee',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Visual Keran Air
    this.add.rectangle(centerX, sinkY - 140, 30, 45, 0x64748b).setStrokeStyle(2, 0x94a3b8);
    this.add.rectangle(centerX, sinkY - 120, 60, 15, 0x94a3b8).setStrokeStyle(1, 0xcbd5e1);

    // Graphics untuk Aliran Air & Gelembung
    this.waterGraphics = this.add.graphics();
    this.bubblesGroup = this.add.group();

    // Area Interaktif Gosok Tangan (Sink Basin)
    this.add.rectangle(centerX, sinkY + 30, 580, 240, 0x1e293b).setStrokeStyle(2, 0x334155);
    this.instructionText = this.add.text(centerX, sinkY + 30, 'Tekan & Gerakkan Kursor (Drag/Move) secara aktif di Area ini untuk MENGGOSOK TANGAN!', {
      fontFamily: 'Arial',
      fontSize: '17px',
      color: '#38bdf8',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5).setVisible(false);

    this.sinkInteractiveZone = this.add.zone(centerX, sinkY + 30, 580, 240)
      .setInteractive({ useHandCursor: true });

    // Scrub Progress Bar (Digunakan pada Langkah 3)
    const barY = sinkY + 180;
    this.progressBarBg = this.add.rectangle(centerX, barY, 500, 26, 0x334155).setStrokeStyle(2, 0x475569).setVisible(false);
    this.progressBarFill = this.add.rectangle(centerX - 248, barY, 0, 22, 0x10b981).setOrigin(0, 0.5).setVisible(false);
    this.progressText = this.add.text(centerX, barY, 'Gosok Tangan: 0% / 100%', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setVisible(false);

    // Interaksi Gosok Tangan (Step 3)
    this.sinkInteractiveZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.currentStep === 3) {
        this.handleScrubbing(pointer.x, pointer.y);
      }
    });
    this.sinkInteractiveZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.currentStep === 3) {
        this.handleScrubbing(pointer.x, pointer.y);
      }
    });

    // PANEL STATUS KEBERSIHAN TANGAN (Atas/Kiri)
    this.statusBox = this.add.rectangle(centerX, sinkY - 260, 680, 46, 0x1e293b)
      .setStrokeStyle(2, 0x475569);
    this.statusText = this.add.text(centerX, sinkY - 260, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // PANEL TOMBOL 4 LANGKAH CUCI TANGAN (TANPA EMOJI/EMOTICON)
    const btnContainerY = centerY + 240;
    this.add.text(centerX, btnContainerY - 45, 'IKUTI 4 LANGKAH STANDAR STERILISASI TANGAN:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#fde047',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const stepsInfo = [
      { step: 1, label: '1. Basahi Tangan' },
      { step: 2, label: '2. Gunakan Sabun' },
      { step: 3, label: '3. Gosok Tangan (20s)' },
      { step: 4, label: '4. Bilas & Keringkan' },
    ];

    const btnCols = [centerX - 360, centerX - 120, centerX + 120, centerX + 360];

    for (let i = 0; i < stepsInfo.length; i++) {
      const info = stepsInfo[i];
      const btnX = btnCols[i];
      const btnBox = this.add.rectangle(btnX, btnContainerY, 220, 52, 0x334155)
        .setInteractive({ useHandCursor: true });
      const btnText = this.add.text(btnX, btnContainerY, info.label, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      btnBox.on('pointerdown', () => this.executeStep(info.step));

      this.stepButtons.push({ box: btnBox, text: btnText, step: info.step });
    }

    // Tombol Ulang / Reset (Tanpa Emoticon)
    const resetBtn = this.add.text(centerX + 310, sinkY - 260, '[ Ulangi ]', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#facc15',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    resetBtn.on('pointerover', () => resetBtn.setColor('#fef08a'));
    resetBtn.on('pointerout', () => resetBtn.setColor('#facc15'));
    resetBtn.on('pointerdown', () => this.resetSimulation());

    // NOTIFIKASI BAR
    this.notifBox = this.add.rectangle(centerX, 930, 780, 48, 0x1e293b, 0.95)
      .setStrokeStyle(2, 0xfacc15)
      .setDepth(2000);
    this.notifText = this.add.text(centerX, 930, 'Langkah 1: Klik tombol "Basahi Tangan" untuk mengalirkan air ke wastafel.', {
      fontFamily: 'Arial',
      fontSize: '17px',
      color: '#fde047',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2001);

    // TOMBOL KEMBALI
    const closeBtn = this.add.text(centerX, 990, '[ KEMBALI KE LABORATORIUM (ESC) ]', {
      fontFamily: 'Arial',
      fontSize: '19px',
      color: '#ef4444',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => closeBtn.setColor('#ff8888'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#ef4444'));
    closeBtn.on('pointerdown', () => this.closeMenu());

    // Inisialisasi UI Pertama
    this.updateStatusUI();
    this.updateButtonsUI();

    // Setup ESC Key
    this.escKeyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.closeMenu();
      }
    };
    window.addEventListener('keydown', this.escKeyHandler);
  }

  update(): void {
    // Animasi aliran air visual jika keran dinyalakan
    this.waterGraphics.clear();
    if (this.isWaterRunning) {
      this.waterAnimPhase = (this.waterAnimPhase + 8) % 100;
      const sinkY = this.scale.height / 2 - 40;
      const centerX = this.scale.width / 2;

      // Draw water stream
      this.waterGraphics.fillStyle(0x38bdf8, 0.6);
      this.waterGraphics.fillRect(centerX - 14, sinkY - 112, 28, 180);

      // Draw moving water droplets
      this.waterGraphics.fillStyle(0xe0f2fe, 0.9);
      for (let i = 0; i < 4; i++) {
        const dropY = sinkY - 100 + ((this.waterAnimPhase + i * 25) % 160);
        this.waterGraphics.fillCircle(centerX + (i % 2 === 0 ? -6 : 6), dropY, 5);
      }
    }
  }

  private executeStep(step: number): void {
    if (step !== this.currentStep) {
      if (step < this.currentStep) {
        this.showNotification(`Langkah ke-${step} sudah selesai. Lanjutkan ke langkah berikutnya!`, '#fbbf24');
      } else {
        this.showNotification(`Silakan selesaikan Langkah ke-${this.currentStep} terlebih dahulu sesuai prosedur!`, '#f87171');
      }
      return;
    }

    if (step === 1) {
      // Langkah 1: Basahi Tangan
      this.isWaterRunning = true;
      this.showNotification('Air mengalir... Membasahi seluruh telapak dan punggung tangan.', '#38bdf8');
      
      this.time.delayedCall(1600, () => {
        this.isWaterRunning = false;
        this.currentStep = 2;
        this.showNotification('Tangan basah siap! Klik Langkah 2: "Gunakan Sabun".', '#4ade80');
        this.updateButtonsUI();
      });

    } else if (step === 2) {
      // Langkah 2: Ambil Sabun (Diberikan durasi proses yang realistis 2.2 detik)
      this.hasSoap = true;
      this.showNotification('Sabun antiseptik dituangkan... Meratakan cairan sabun ke permukaan tangan...', '#38bdf8');
      
      this.time.delayedCall(2200, () => {
        this.currentStep = 3;
        this.lastScrubTime = 0;
        this.showNotification('Sabun merata! Sekarang geser & gerakkan kursor di area dalam wastafel untuk MENGGOSOK TANGAN.', '#4ade80');
        this.updateButtonsUI();
      });

    } else if (step === 3) {
      // Langkah 3: Gosok Tangan
      this.handleScrubbing(this.scale.width / 2, this.scale.height / 2);

    } else if (step === 4) {
      // Langkah 4: Bilas & Keringkan
      this.isWaterRunning = true;
      this.instructionText.setVisible(false);
      this.progressBarBg.setVisible(false);
      this.progressBarFill.setVisible(false);
      this.progressText.setVisible(false);

      this.showNotification('Membilas busa sabun dengan air mengalir & mengeringkan tangan menggunakan lap steril...', '#38bdf8');

      this.time.delayedCall(2400, () => {
        this.isWaterRunning = false;
        this.hasSoap = false;
        this.scrubProgress = 0;
        this.currentStep = 5; // Selesai
        this.registry.set('hasWashedHands', true);
        this.bubblesGroup.clear(true, true);

        this.updateStatusUI();
        this.updateButtonsUI();
        this.showNotification('Sempurna! Tangan Anda kini steril & bebas dari residu bahan kimia.', '#4ade80');
      });
    }
  }

  private handleScrubbing(x: number, y: number): void {
    if (this.currentStep !== 3) return;

    // Throttle agar penggosokan butuh proses sekitar 6-8 detik gerakan aktif (tidak langsung selesai tiba-tiba)
    const now = Date.now();
    if (now - this.lastScrubTime < 130) {
      return;
    }
    this.lastScrubTime = now;

    this.scrubProgress = Math.min(100, Number((this.scrubProgress + 2.5).toFixed(1)));
    this.updateProgressUI();

    // Spawn gelembung busa sabun visual
    if (Math.random() < 0.6) {
      const bubble = this.add.circle(
        x + Phaser.Math.Between(-80, 80),
        y + Phaser.Math.Between(-50, 50),
        Phaser.Math.Between(8, 16),
        0xe0f2fe,
        0.7
      ).setStrokeStyle(2, 0xffffff);

      this.bubblesGroup.add(bubble);

      this.tweens.add({
        targets: bubble,
        y: bubble.y - Phaser.Math.Between(30, 60),
        alpha: 0,
        scale: 1.4,
        duration: Phaser.Math.Between(800, 1500),
        onComplete: () => bubble.destroy(),
      });
    }

    if (this.scrubProgress >= 100) {
      this.currentStep = 4;
      this.instructionText.setVisible(false);
      this.showNotification('Tangan sudah digosok bersih merata! Sekarang klik Langkah 4 untuk Membilas & Mengeringkan.', '#38bdf8');
      this.updateButtonsUI();
    }
  }

  private updateProgressUI(): void {
    if (this.currentStep === 3) {
      this.progressBarBg.setVisible(true);
      this.progressBarFill.setVisible(true);
      this.progressText.setVisible(true);
      this.instructionText.setVisible(true);

      const fillWidth = (this.scrubProgress / 100) * 496;
      this.progressBarFill.width = fillWidth;
      this.progressText.setText(`Gosok Tangan: ${Math.floor(this.scrubProgress)}% / 100%`);
    } else {
      this.progressBarBg.setVisible(false);
      this.progressBarFill.setVisible(false);
      this.progressText.setVisible(false);
      this.instructionText.setVisible(false);
    }
  }

  private updateButtonsUI(): void {
    for (let i = 0; i < this.stepButtons.length; i++) {
      const btn = this.stepButtons[i];
      if (!btn || !btn.box || !btn.text || !btn.box.active || !btn.text.active) continue;
      if (btn.step === this.currentStep) {
        // Tombol Aktif / Sekarang
        btn.box.setFillStyle(0x0284c7);
        btn.box.setStrokeStyle(3, 0x38bdf8);
        btn.text.setColor('#ffffff');
      } else if (btn.step < this.currentStep) {
        // Tombol Sudah Selesai
        btn.box.setFillStyle(0x064e3b);
        btn.box.setStrokeStyle(2, 0x10b981);
        btn.text.setColor('#6ee7b7');
      } else {
        // Tombol Belum Bisa Diakses
        btn.box.setFillStyle(0x1e293b);
        btn.box.setStrokeStyle(1, 0x334155);
        btn.text.setColor('#64748b');
      }
    }
    this.updateProgressUI();
  }

  private updateStatusUI(): void {
    const isClean = Boolean(this.registry.get('hasWashedHands'));

    if (isClean) {
      this.statusBox.setFillStyle(0x064e3b);
      this.statusBox.setStrokeStyle(2, 0x10b981);
      this.statusText.setText('STATUS: TANGAN STERIL & BERSIH DARI KONTAMINAN (AMAN)');
      this.statusText.setColor('#6ee7b7');
    } else {
      this.statusBox.setFillStyle(0x7f1d1d);
      this.statusBox.setStrokeStyle(2, 0xef4444);
      this.statusText.setText('STATUS: TANGAN BERKONTAMINASI RESIDU KIMIA (BELUM STERIL)');
      this.statusText.setColor('#fca5a5');
    }
  }

  private resetSimulation(): void {
    this.currentStep = 1;
    this.scrubProgress = 0;
    this.isWaterRunning = false;
    this.hasSoap = false;
    this.lastScrubTime = 0;
    this.registry.set('hasWashedHands', false);
    this.bubblesGroup.clear(true, true);

    this.updateStatusUI();
    this.updateButtonsUI();
    this.showNotification('Simulasi direset. Mulai kembali dari Langkah 1: "Basahi Tangan".', '#facc15');
  }

  private showNotification(msg: string, colorHex: string): void {
    this.notifText.setText(msg);
    this.notifText.setColor(colorHex);
  }

  private closeMenu(): void {
    window.removeEventListener('keydown', this.escKeyHandler);
    this.scene.resume('MainScene');
    this.scene.stop();
  }
}
