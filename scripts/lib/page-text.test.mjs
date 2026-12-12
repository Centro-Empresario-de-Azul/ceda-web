import { describe, expect, it } from 'vitest';
import { cleanPageText, ocrTextFromTsv, pageText, repairLigatures } from './page-text.mjs';

describe('cleanPageText', () => {
  it('rejoins hyphenated line breaks and folds whitespace', () => {
    expect(cleanPageText('nuevas formas de comercia-\nlización.\n\n  Hola\f')).toBe(
      'nuevas formas de comercialización. Hola',
    );
  });

  it('keeps a real hyphen before a capital', () => {
    expect(cleanPageText('Ruta-\nNacional')).toBe('Ruta- Nacional');
  });

  it('rejoins a hyphenated break that came out as a space', () => {
    expect(cleanPageText('la Funda- ción')).toBe('la Fundación');
    expect(cleanPageText('pre- y posventa')).toBe('pre- y posventa');
    expect(cleanPageText('CEDA- con sede')).toBe('CEDA- con sede');
  });

  it('closes up letter-spaced display type but not one-letter words', () => {
    expect(cleanPageText('P I Z Z A S y media')).toBe('PIZZAS y media');
    expect(cleanPageText('a y o')).toBe('a y o');
  });
});

describe('repairLigatures', () => {
  const ocr = 'Participaron las instituciones con beneficios y la oficina';

  it('restores a ligature the text layer turned into a space', () => {
    expect(repairLigatures('par ciparon las ins tuciones', ocr)).toBe(
      'participaron las instituciones',
    );
  });

  it('restores a ligature the text layer dropped', () => {
    expect(repairLigatures('nuevos benecios, la ocina', ocr)).toBe('nuevos beneficios, la oficina');
  });

  it('keeps the case of capitalised words and leaves real word pairs alone', () => {
    expect(repairLigatures('Par cipan', 'participan')).toBe('Participan');
    expect(repairLigatures('de la', 'de la dela')).toBe('de la');
  });

  it('changes nothing the reference does not confirm', () => {
    expect(repairLigatures('par ciparon', '')).toBe('par ciparon');
  });
});

describe('pageText', () => {
  const body = 'El CEDA recibió al intendente para conversar sobre los temas del sector comercial.';

  it('uses OCR when the text layer is missing most of the page', () => {
    expect(pageText('', 'INVITACIÓN\nMartes 10 de Junio en España 620')).toBe(
      'INVITACIÓN Martes 10 de Junio en España 620',
    );
  });

  it('keeps the text layer and appends only what OCR found that it lacks', () => {
    const ocr = `${body}\n\nPromociones, sorteos, música y danza`;
    expect(pageText(body, ocr)).toBe(`${body} Promociones, sorteos, música y danza`);
  });

  it('drops OCR blocks that repeat the text layer or read as noise', () => {
    const ocr = `${body.replace('intendente', 'intendcnte')}\n\n» -= vrvv ~ ||`;
    expect(pageText(body, ocr)).toBe(body);
  });
});

describe('ocrTextFromTsv', () => {
  const header = 'level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tl\tt\tw\th\tconf\ttext';
  const word = (block, line, conf, text) =>
    `5\t1\t${block}\t1\t${line}\t1\t0\t0\t0\t0\t${conf}\t${text}`;

  it('keeps confident words, grouped into lines and blocks', () => {
    const tsv = [
      header,
      word(1, 1, 96, 'Martes'),
      word(1, 1, 91, '10'),
      word(1, 2, 88, 'Junio'),
      word(2, 1, 12, 'vrvv'),
      word(3, 1, 90, 'CEDA'),
    ].join('\n');
    expect(ocrTextFromTsv(tsv)).toBe('Martes 10\nJunio\n\nCEDA');
  });
});
