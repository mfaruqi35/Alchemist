import Phaser from 'phaser';

export default class APDScene extends Phaser.Scene {
  private escKeyHandler!: (event: KeyboardEvent) => void;
  private statusBox!: Phaser.GameObjects.Rectangle;
  private statusText!: Phaser.GameObjects.Text;
  private equipBtnBox!: Phaser.GameObjects.Rectangle;
  private equipBtnText!: Phaser.GameObjects.Text;
  private notifText!: Phaser.GameObjects.Text;

  constructor() {
    super('APDScene');
  }

  preload(): void {
    this.load.image('scene_background_apd', '/images/apdWorkspace.webp');
  }

  create(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    // Background Image & Dark Backdrop
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0, 0);
    const bg = this.add.image(centerX, centerY, 'scene_background_apd');
    const scaleX = width / bg.width;
    const scaleY = height / bg.height;
    bg.setScale(Math.max(scaleX, scaleY));

    // Panel Utama
    const panelW = 720;
    const panelH = 520;
    this.add.rectangle(centerX, centerY, panelW, panelH, 0x0f172a, 0.95)
      .setStrokeStyle(3, 0x3b82f6);

    // Judul Panel
    this.add.text(centerX, centerY - 210, 'LEMARI ALAT PELINDUNG DIRI (APD)', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#60a5fa',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(centerX, centerY - 170, 'Standar Keselamatan Wajib Laboratorium Kimia', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    // Daftar Kelengkapan APD
    const checklistText = 
      'Kelengkapan APD yang akan dikenakan:\n\n' +
      ' ✔ Jas Laboratorium (Lab Coat - Melindungi dari percikan bahan kimia)\n' +
      ' ✔ Kacamata Pengaman (Safety Goggles - Melindungi mata)\n' +
      ' ✔ Sarung Tangan Nitril (Safety Gloves - Melindungi tangan)\n' +
      ' ✔ Sepatu Tertutup (Closed Shoes - Melindungi kaki)';

    this.add.text(centerX - 300, centerY - 130, checklistText, {
      fontFamily: 'Arial',
      fontSize: '17px',
      color: '#e2e8f0',
      lineSpacing: 8,
    });

    // Status Area Box
    this.statusBox = this.add.rectangle(centerX, centerY + 40, 620, 50, 0x1e293b)
      .setStrokeStyle(2, 0x475569);
    this.statusText = this.add.text(centerX, centerY + 40, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Tombol Interaktif (Kenakan / Lepaskan APD)
    this.equipBtnBox = this.add.rectangle(centerX, centerY + 120, 380, 56, 0x10b981)
      .setInteractive({ useHandCursor: true });
    this.equipBtnText = this.add.text(centerX, centerY + 120, '', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.equipBtnBox.on('pointerover', () => {
      this.equipBtnBox.setStrokeStyle(3, 0xffffff);
    });
    this.equipBtnBox.on('pointerout', () => {
      this.equipBtnBox.setStrokeStyle(0);
    });
    this.equipBtnBox.on('pointerdown', () => {
      this.toggleAPD();
    });

    // Notifikasi sementara
    this.notifText = this.add.text(centerX, centerY + 180, '', {
      fontFamily: 'Arial',
      fontSize: '16px',
      fontStyle: 'italic',
      color: '#facc15',
    }).setOrigin(0.5);

    // Tombol Tutup / Kembali
    const closeBtn = this.add.text(centerX, centerY + 230, '[ Kembali ke Laboratorium (ESC) ]', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ef4444',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => closeBtn.setColor('#ff8888'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#ef4444'));
    closeBtn.on('pointerdown', () => this.closeMenu());

    // Update UI Pertama Kali
    this.updateUI();

    // Setup ESC Key
    this.escKeyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.closeMenu();
      }
    };
    window.addEventListener('keydown', this.escKeyHandler);
  }

  private toggleAPD(): void {
    const currentStatus = Boolean(this.registry.get('hasAPD'));
    const newStatus = !currentStatus;
    this.registry.set('hasAPD', newStatus);

    this.updateUI();

    if (newStatus) {
      this.notifText.setText('✅ APD Lengkap berhasil dikenakan! Anda siap bekerja di laboratorium.');
      this.notifText.setColor('#4ade80');
    } else {
      this.notifText.setText('⚠️ APD telah dilepaskan. Ingatlah untuk mengenakannya kembali saat praktikum.');
      this.notifText.setColor('#f87171');
    }
  }

  private updateUI(): void {
    const hasAPD = Boolean(this.registry.get('hasAPD'));

    if (hasAPD) {
      this.statusBox.setFillStyle(0x064e3b);
      this.statusBox.setStrokeStyle(2, 0x10b981);
      this.statusText.setText('STATUS: APD LENGKAP DIPAKAI (AMAN)');
      this.statusText.setColor('#6ee7b7');

      this.equipBtnBox.setFillStyle(0xd97706);
      this.equipBtnText.setText('🔕 LEPASKAN APD');
    } else {
      this.statusBox.setFillStyle(0x7f1d1d);
      this.statusBox.setStrokeStyle(2, 0xef4444);
      this.statusText.setText('STATUS: BELUM MENGENAKAN APD (BAHAYA)');
      this.statusText.setColor('#fca5a5');

      this.equipBtnBox.setFillStyle(0x059669);
      this.equipBtnText.setText('🥼 KENAKAN APD LENGKAP');
    }
  }

  private closeMenu(): void {
    window.removeEventListener('keydown', this.escKeyHandler);
    this.scene.resume('MainScene');
    this.scene.stop();
  }
}
