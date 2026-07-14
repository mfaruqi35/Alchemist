import Phaser from 'phaser';

export interface StorageItemData {
  id: string;
  name: string;
  key: string;
}

export default class StorageScene extends Phaser.Scene {
  private escKeyHandler!: (event: KeyboardEvent) => void;
  private notifText!: Phaser.GameObjects.Text;
  private notifBox!: Phaser.GameObjects.Rectangle;
  private inventorySlotGroup!: Phaser.GameObjects.Group;

  constructor() {
    super('StorageScene');
  }

  preload(): void {
    this.load.image('scene_background_storage', '/images/storageWorkspace.webp');
    this.load.image('item_erlenmeyer', '/images/erlenmeyer2.webp');
    this.load.image('item_buret', '/images/buret.webp');
    this.load.image('item_hcl', '/images/item11.webp');
    this.load.image('item_naoh', '/images/item12.webp');
    this.load.image('item_pp', '/images/item13.webp');
    this.load.image('item_beaker', '/images/item14.webp');
  }

  create(): void {
    if (this.registry.get('inventory') === undefined) {
      this.registry.set('inventory', []);
    }

    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    // Background & Dark Overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0, 0);
    const bg = this.add.image(centerX, centerY, 'scene_background_storage');
    const scaleX = width / bg.width;
    const scaleY = height / bg.height;
    bg.setScale(Math.max(scaleX, scaleY));

    // Title & Info
    this.add.text(centerX, 50, 'GUDANG PENYIMPANAN ALAT & BAHAN KIMIA', {
      fontFamily: 'Arial',
      fontSize: '30px',
      color: '#60a5fa',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(centerX, 90, 'Seret & Lepas (Drag & Drop) dari Lemari Kiri ke Tas Inventaris Kanan, atau klik pada item.', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#cbd5e1',
    }).setOrigin(0.5);

    this.inventorySlotGroup = this.add.group();

    // 1. LEMARI STORAGE (Panel Kiri)
    const leftX = 370;
    const panelY = 540;
    const panelW = 630;
    const panelH = 620;

    this.add.rectangle(leftX, panelY, panelW, panelH, 0x0f172a, 0.95)
      .setStrokeStyle(3, 0x3b82f6);

    this.add.text(leftX, panelY - 265, '📦 LEMARI STORAGE LABORATORIUM', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#38bdf8',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const storageItems: StorageItemData[] = [
      { id: 'erlenmeyer', name: 'Labu Erlenmeyer', key: 'item_erlenmeyer' },
      { id: 'buret', name: 'Buret Kaca 50 mL', key: 'item_buret' },
      { id: 'hcl', name: 'Larutan HCl 0,2 M', key: 'item_hcl' },
      { id: 'naoh', name: 'Larutan NaOH Unknown', key: 'item_naoh' },
      { id: 'pp', name: 'Indikator PP', key: 'item_pp' },
      { id: 'beaker', name: 'Gelas Kimia 250 mL', key: 'item_beaker' },
    ];

    const leftCols = [210, 370, 530];
    const leftRows = [430, 640];

    for (let i = 0; i < storageItems.length; i++) {
      const item = storageItems[i];
      const colIdx = i % 3;
      const rowIdx = Math.floor(i / 3);
      const slotX = leftCols[colIdx];
      const slotY = leftRows[rowIdx];

      // Slot Box Background
      this.add.rectangle(slotX, slotY, 140, 160, 0x1e293b).setStrokeStyle(2, 0x475569);

      // Item Sprite (Draggable)
      const itemSprite = this.add.sprite(slotX, slotY - 15, item.key);
      itemSprite.setDisplaySize(75, 85);
      itemSprite.setInteractive({ useHandCursor: true });
      this.input.setDraggable(itemSprite);

      itemSprite.setData('id', item.id);
      itemSprite.setData('name', item.name);
      itemSprite.setData('key', item.key);
      itemSprite.setData('startX', slotX);
      itemSprite.setData('startY', slotY - 15);
      itemSprite.setDepth(10);

      // Label Nama Item
      this.add.text(slotX, slotY + 52, item.name, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#e2e8f0',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 130 },
      }).setOrigin(0.5);

      // Click / double-click shortcut to add
      let downTime = 0;
      itemSprite.on('pointerdown', () => { downTime = Date.now(); });
      itemSprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (Date.now() - downTime < 300 && Math.abs(pointer.upX - pointer.downX) < 5 && Math.abs(pointer.upY - pointer.downY) < 5) {
          this.addItemToInventory(item);
        }
      });
    }

    // 2. TAS INVENTARIS PEMAIN (Panel Kanan)
    const rightX = 1125;
    this.add.rectangle(rightX, panelY, panelW, panelH, 0x0f172a, 0.95)
      .setStrokeStyle(3, 0x10b981);

    this.add.text(rightX, panelY - 265, '🎒 TAS INVENTARIS PEMAIN (6 SLOT)', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#34d399',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const rightCols = [965, 1125, 1285];
    const rightRows = [430, 640];

    for (let i = 0; i < 6; i++) {
      const colIdx = i % 3;
      const rowIdx = Math.floor(i / 3);
      const slotX = rightCols[colIdx];
      const slotY = rightRows[rowIdx];

      // Drop Zone untuk Drag and Drop
      const dropZone = this.add.zone(slotX, slotY, 144, 164).setRectangleDropZone(144, 164);
      dropZone.setData('slotIndex', i);
      dropZone.setData('type', 'inventory_slot');
    }

    // 3. NOTIFIKASI BAR
    this.notifBox = this.add.rectangle(centerX, 930, 750, 48, 0x1e293b, 0.95)
      .setStrokeStyle(2, 0xfacc15)
      .setDepth(2000);
    this.notifText = this.add.text(centerX, 930, 'Pilih atau seret barang dari Lemari ke Tas Inventaris Anda.', {
      fontFamily: 'Arial',
      fontSize: '17px',
      color: '#fde047',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2001);

    // 4. TOMBOL KEMBALI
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

    // Setup Drag & Drop Handlers
    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite) => {
      gameObject.setDepth(1500);
      gameObject.setTint(0x86efac);
      gameObject.setData('dropped', false);
    });

    this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite, dragX: number, dragY: number) => {
      gameObject.x = dragX;
      gameObject.y = dragY;
    });

    this.input.on('drop', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite, dropZone: Phaser.GameObjects.Zone) => {
      if (dropZone.getData('type') === 'inventory_slot') {
        const item: StorageItemData = {
          id: gameObject.getData('id'),
          name: gameObject.getData('name'),
          key: gameObject.getData('key'),
        };

        const success = this.addItemToInventory(item);
        if (success) {
          gameObject.setData('dropped', true);
        }
      }
    });

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite) => {
      // Selalu kembalikan icon di storage ke posisi awalnya agar lemari tetap penuh
      this.tweens.add({
        targets: gameObject,
        x: gameObject.getData('startX'),
        y: gameObject.getData('startY'),
        duration: 200,
        ease: 'Back.easeOut',
        onComplete: () => {
          gameObject.clearTint();
          gameObject.setDepth(10);
        }
      });
    });

    // Render Inventory UI Pertama Kali
    this.refreshInventoryUI();

    // Setup ESC Key
    this.escKeyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.closeMenu();
      }
    };
    window.addEventListener('keydown', this.escKeyHandler);
  }

  private addItemToInventory(item: StorageItemData): boolean {
    const inventory: StorageItemData[] = this.registry.get('inventory') || [];
    if (inventory.length >= 6) {
      this.showNotification('⚠️ Tas Inventaris sudah penuh (Maksimal 6 slot)! Hapus barang terlebih dahulu.', '#f87171');
      return false;
    }

    inventory.push(item);
    this.registry.set('inventory', inventory);
    this.showNotification(`✅ "${item.name}" berhasil dimasukkan ke Tas Inventaris!`, '#4ade80');
    this.refreshInventoryUI();
    return true;
  }

  private removeItemFromInventory(index: number): void {
    const inventory: StorageItemData[] = this.registry.get('inventory') || [];
    if (index >= 0 && index < inventory.length) {
      const removed = inventory[index];
      inventory.splice(index, 1);
      this.registry.set('inventory', inventory);
      this.showNotification(`🔄 "${removed.name}" dikeluarkan dari Tas Inventaris.`, '#fbbf24');
      this.refreshInventoryUI();
    }
  }

  private refreshInventoryUI(): void {
    this.inventorySlotGroup.clear(true, true);

    const inventory: StorageItemData[] = this.registry.get('inventory') || [];
    const rightCols = [965, 1125, 1285];
    const rightRows = [430, 640];

    for (let i = 0; i < 6; i++) {
      const colIdx = i % 3;
      const rowIdx = Math.floor(i / 3);
      const slotX = rightCols[colIdx];
      const slotY = rightRows[rowIdx];

      // Slot Box Visual
      const slotBg = this.add.rectangle(slotX, slotY, 140, 160, 0x1e293b)
        .setStrokeStyle(2, i < inventory.length ? 0x10b981 : 0x475569);
      this.inventorySlotGroup.add(slotBg);

      if (i < inventory.length) {
        const item = inventory[i];

        // Item Sprite
        const itemSprite = this.add.sprite(slotX, slotY - 15, item.key);
        itemSprite.setDisplaySize(75, 85);
        this.inventorySlotGroup.add(itemSprite);

        // Label Nama Item
        const nameText = this.add.text(slotX, slotY + 45, item.name, {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#ffffff',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 130 },
        }).setOrigin(0.5);
        this.inventorySlotGroup.add(nameText);

        // Tombol Hapus (X)
        const delBtn = this.add.text(slotX + 55, slotY - 65, '✖', {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#ef4444',
          fontStyle: 'bold',
          backgroundColor: '#333333',
          padding: { x: 5, y: 3 },
        })
          .setOrigin(0.5)
          .setInteractive({ useHandCursor: true });

        delBtn.on('pointerover', () => delBtn.setColor('#ff8888'));
        delBtn.on('pointerout', () => delBtn.setColor('#ef4444'));
        delBtn.on('pointerdown', () => this.removeItemFromInventory(i));
        this.inventorySlotGroup.add(delBtn);

      } else {
        // Label Slot Kosong
        const emptyText = this.add.text(slotX, slotY, 'Kosong\n(Drop di Sini)', {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#64748b',
          align: 'center',
        }).setOrigin(0.5);
        this.inventorySlotGroup.add(emptyText);
      }
    }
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
