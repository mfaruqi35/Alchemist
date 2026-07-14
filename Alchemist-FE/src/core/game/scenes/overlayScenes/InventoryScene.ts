import Phaser from 'phaser';

import { StorageItemData } from '../workspaceScenes/StorageScene';

export default class InventoryScene extends Phaser.Scene {
  private escKeyHandler!: (event: KeyboardEvent) => void;

  constructor() {
    super('InventoryScene');
  }

  preload(): void {
    this.load.image('item_erlenmeyer', '/images/erlenmeyer2.webp');
    this.load.image('item_buret', '/images/buret.webp');
    this.load.image('item_hcl', '/images/item11.webp');
    this.load.image('item_naoh', '/images/item12.webp');
    this.load.image('item_pp', '/images/item13.webp');
    this.load.image('item_beaker', '/images/item14.webp');
  }

  create(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    // Dark backdrop
    this.add.rectangle(0, 0, width, height, 0x000000, 0.75).setOrigin(0, 0);

    // Inventory Window Panel
    const panelW = 680;
    const panelH = 540;
    this.add.rectangle(centerX, centerY, panelW, panelH, 0x0f172a, 0.95)
      .setStrokeStyle(3, 0x10b981);

    // Judul Inventaris
    this.add.text(centerX, centerY - 220, '🎒 TAS INVENTARIS BAHAN KIMIA & ALAT', {
      fontFamily: 'Arial',
      fontSize: '26px',
      color: '#34d399',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(centerX, centerY - 180, 'Kunjungi Lemari Storage (Storage Workspace) untuk mengambil atau mengembalikan barang.', {
      fontFamily: 'Arial',
      fontSize: '15px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    const inventory: StorageItemData[] = this.registry.get('inventory') || [];

    const cols = [centerX - 170, centerX, centerX + 170];
    const rows = [centerY - 60, centerY + 130];

    for (let i = 0; i < 6; i++) {
      const colIdx = i % 3;
      const rowIdx = Math.floor(i / 3);
      const slotX = cols[colIdx];
      const slotY = rows[rowIdx];

      // Slot Box Visual
      this.add.rectangle(slotX, slotY, 140, 160, 0x1e293b)
        .setStrokeStyle(2, i < inventory.length ? 0x10b981 : 0x475569);

      if (i < inventory.length) {
        const item = inventory[i];

        // Item Sprite
        const itemSprite = this.add.sprite(slotX, slotY - 15, item.key);
        itemSprite.setDisplaySize(75, 85);

        // Label Nama Item
        this.add.text(slotX, slotY + 48, item.name, {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#ffffff',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 130 },
        }).setOrigin(0.5);

      } else {
        // Label Slot Kosong
        this.add.text(slotX, slotY, 'Kosong', {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#64748b',
          align: 'center',
        }).setOrigin(0.5);
      }
    }

    const closeBtn = this.add.text(centerX, centerY + 235, '[ Tutup Tas Inventaris (ESC) ]', {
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

    this.escKeyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'i' || event.key === 'I') {
        this.closeMenu();
      }
    };
    window.addEventListener('keydown', this.escKeyHandler);
  }

  private closeMenu(): void {
    window.removeEventListener('keydown', this.escKeyHandler);
    this.scene.resume('MainScene');
    this.scene.stop();
  }
}
