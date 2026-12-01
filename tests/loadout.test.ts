import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import { CHEST_HINT, specialLoadout, weaponLoadout, type Loadout } from '../src/loadout';
import { defaultSave } from '../src/meta';
import { SPECIALS } from '../src/specialData';
import { WEAPONS } from '../src/weaponData';

const card = (loadout: Loadout, id: string) => loadout.cards.find((c) => c.id === id)!;
const ids = (loadout: Loadout) => loadout.cards.map((c) => c.id);

describe('Menu : armes et pouvoirs, ceux des coffres compris', () => {
  it('montre dès la première partie toutes les armes et tous les pouvoirs, dans l’ordre du catalogue (coffres en dernier)', () => {
    const save = defaultSave();
    expect(ids(weaponLoadout(save, null))).toEqual(WEAPONS.map((w) => w.id));
    expect(ids(specialLoadout(save, null))).toEqual(SPECIALS.map((s) => s.id));
    expect(ids(weaponLoadout(save, null)).slice(-1)).toEqual(['mines']);
    expect(ids(specialLoadout(save, null)).slice(-2)).toEqual(['dash', 'beam']);
  });

  it('marque « Coffres » les objets de coffre non trouvés, verrouillés', () => {
    const save = defaultSave();
    for (const c of [card(weaponLoadout(save, null), 'mines'), card(specialLoadout(save, null), 'dash'), card(specialLoadout(save, null), 'beam')]) {
      expect(c, c.id).toMatchObject({ unlocked: false, selected: false, previewing: false, status: '{gift} Coffres' });
    }
  });

  it.each([
    ['mines', weaponLoadout, 'rifle'],
    ['dash', specialLoadout, 'blast'],
    ['beam', specialLoadout, 'blast'],
  ])('met %s en aperçu : « Aperçu », la mention des coffres, rien à acheter et rien de changé dans la sauvegarde', (id, loadoutOf, chosen) => {
    const save = defaultSave();
    save.gold = 1_000_000;
    const loadout = loadoutOf(save, id);
    expect(card(loadout, id)).toMatchObject({ unlocked: false, selected: false, previewing: true, status: 'Aperçu' });
    expect(loadout.shownId).toBe(id);
    expect(loadout.hint).toBe(CHEST_HINT);
    expect(CHEST_HINT).toBe(' (à trouver dans les coffres)');
    expect(loadout.forSale).toBeNull();
    // Le choix reste l'élément possédé, et lui seul.
    expect(card(loadout, chosen).selected).toBe(true);
    expect(loadout.cards.filter((c) => c.previewing)).toHaveLength(1);
    expect(save).toEqual({ ...defaultSave(), gold: 1_000_000 });
  });

  it('un objet de coffre trouvé se choisit comme les autres, sans mention des coffres, même si on le regardait', () => {
    const save = defaultSave();
    save.weapons.push('mines');
    save.specials.push('dash');
    const weapons = weaponLoadout(save, 'mines');
    expect(card(weapons, 'mines')).toMatchObject({ unlocked: true, previewing: false, status: 'Choisir' });
    expect(weapons).toMatchObject({ shownId: 'rifle', hint: '', forSale: null });
    save.weapon = 'mines';
    save.special = 'dash';
    expect(card(weaponLoadout(save, null), 'mines')).toMatchObject({ selected: true, status: 'Choisie' });
    expect(weaponLoadout(save, null)).toMatchObject({ shownId: 'mines', hint: '' });
    expect(card(specialLoadout(save, null), 'dash')).toMatchObject({ selected: true, status: 'Choisi' });
    expect(specialLoadout(save, null)).toMatchObject({ shownId: 'dash', hint: '' });
    // L'autre pouvoir de coffre reste à trouver.
    expect(card(specialLoadout(save, null), 'beam').status).toBe('{gift} Coffres');
  });

  it('ne change rien aux armes et pouvoirs payants : prix sur la carte, aperçu à vendre, sans mention', () => {
    const save = defaultSave();
    expect(card(weaponLoadout(save, null), 'aura')).toMatchObject({ unlocked: false, status: '{coin} 1200' });
    expect(card(specialLoadout(save, null), 'chain')).toMatchObject({ unlocked: false, status: '{coin} 1800' });
    const weapons = weaponLoadout(save, 'aura');
    expect(card(weapons, 'aura')).toMatchObject({ previewing: true, status: '{coin} 1200' });
    expect(weapons).toMatchObject({ shownId: 'aura', hint: '', forSale: { id: 'aura', cost: 1200 } });
    const specials = specialLoadout(save, 'chain');
    expect(specials).toMatchObject({ shownId: 'chain', hint: '', forSale: { id: 'chain', cost: 1800 } });
    expect(weaponLoadout(save, null)).toMatchObject({ shownId: 'rifle', hint: '', forSale: null });
    expect(card(specialLoadout(save, null), 'blast')).toMatchObject({ selected: true, status: 'Choisi' });
  });

  it('ignore un aperçu inconnu', () => {
    expect(weaponLoadout(defaultSave(), 'bazooka')).toMatchObject({ shownId: 'rifle', hint: '', forSale: null });
  });

  it('annonce dans l’onglet Coffres un héros, une arme ou un pouvoir spécial « exclusif », plus rien de « secret »', () => {
    expect(indexHtml).toContain('Amulettes, apparences, pièces… et peut-être un héros, une arme ou un pouvoir spécial exclusif');
    expect(indexHtml).not.toMatch(/secr[èe]te/i);
  });
});
