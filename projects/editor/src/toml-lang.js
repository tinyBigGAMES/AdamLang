/*
  Adam™ Programming Language

  Copyright © 2026-present tinyBigGAMES™ LLC
  All Rights Reserved.

  https://adamlang.org

  SPDX-License-Identifier: MPL-2.0

  This Source Code Form is subject to the terms of the
  Mozilla Public License, v. 2.0. If a copy of the MPL
  was not distributed with this file, You can obtain one
  at https://mozilla.org/MPL/2.0/.

  ---

  Adam Editor - TOML for Monaco (Monarch tokenizer): project.toml,
  project.lock, the packages' and cimport's .toml files. Monaco ships no
  TOML language.

  The rules follow TOML 1.0: # comments, bare / quoted / dotted keys,
  [table] and [[array of tables]] headers, basic and literal strings and
  their multi-line forms, integers (decimal, 0x, 0o, 0b, '_' separators),
  floats, inf / nan, booleans, dates and times, arrays and inline tables.
  Colours come from the adam-dark theme (adam-lang.js): a key is a
  property, a header a type, a date a number.
*/
'use strict';

var AdamToml = (function () {
  // One key part: bare, "basic" or 'literal'
  var KEY_PART = "(?:[A-Za-z0-9_\\-]+|\"(?:[^\"\\\\]|\\\\.)*\"|'[^']*')";
  // A whole key: parts joined by dots, blanks allowed around each dot
  var KEY = KEY_PART + '(?:[ \\t]*\\.[ \\t]*' + KEY_PART + ')*';

  var MONARCH = {
    defaultToken: '',
    tokenPostfix: '.toml',

    tokenizer: {
      // A header stands at its line's start, so a '[' anywhere else in a line
      // opens an array. Monarch does not look at the end of a line, so nothing
      // here waits for one: a value is whatever is no key and no header
      root: [
        [new RegExp('^([ \\t]*)(\\[\\[)([ \\t]*' + KEY + '[ \\t]*)(\\]\\])'),
          ['', 'delimiter.square', 'type', 'delimiter.square']],
        [new RegExp('^([ \\t]*)(\\[)([ \\t]*' + KEY + '[ \\t]*)(\\])'),
          ['', 'delimiter.square', 'type', 'delimiter.square']],
        [/[ \t\r\n]+/, ''],
        [/#.*$/, 'comment'],
        [new RegExp('(' + KEY + ')([ \\t]*)(=)'), ['property', '', 'operator']],
        [/\[/, 'delimiter.square', '@array'],
        [/\{/, 'delimiter.curly', '@inlineTable'],
        { include: '@scalars' },
        [/[^ \t\r\n#]+/, 'string.invalid']
      ],

      array: [
        [/[ \t\r\n]+/, ''],
        [/#.*$/, 'comment'],
        [/\[/, 'delimiter.square', '@array'],
        [/\]/, 'delimiter.square', '@pop'],
        [/\{/, 'delimiter.curly', '@inlineTable'],
        [/,/, 'delimiter'],
        { include: '@scalars' },
        [/[^ \t\r\n,\]#]+/, 'string.invalid']
      ],

      inlineTable: [
        [/[ \t\r\n]+/, ''],
        [/#.*$/, 'comment'],
        [/\}/, 'delimiter.curly', '@pop'],
        [/,/, 'delimiter'],
        [new RegExp('(' + KEY + ')([ \\t]*)(=)'), ['property', '', 'operator']],
        [/\[/, 'delimiter.square', '@array'],
        [/\{/, 'delimiter.curly', '@inlineTable'],
        { include: '@scalars' },
        [/[^ \t\r\n,}#]+/, 'string.invalid']
      ],

      scalars: [
        [/"""/, 'string', '@multiBasic'],
        [/'''/, 'string', '@multiLiteral'],
        // Unterminated on its line
        [/"(?:[^"\\]|\\.)*$/, 'string.invalid'],
        [/'[^']*$/, 'string.invalid'],
        [/"/, 'string', '@basic'],
        [/'[^']*'/, 'string'],
        [/\d{4}-\d{2}-\d{2}(?:[Tt ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[Zz]|[+\-]\d{2}:\d{2})?)?/, 'number.date'],
        [/\d{2}:\d{2}:\d{2}(?:\.\d+)?/, 'number.date'],
        [/0x[0-9A-Fa-f_]+/, 'number.hex'],
        [/0o[0-7_]+|0b[01_]+/, 'number'],
        [/[+\-]?(?:inf|nan)\b/, 'number.float'],
        [/[+\-]?\d[\d_]*(?:\.\d[\d_]*(?:[eE][+\-]?\d[\d_]*)?|[eE][+\-]?\d[\d_]*)/, 'number.float'],
        [/[+\-]?\d[\d_]*/, 'number'],
        [/(?:true|false)\b/, 'keyword']
      ],

      basic: [
        [/[^\\"]+/, 'string'],
        [/\\(?:[btnfr"\\]|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})/, 'string.escape'],
        [/\\./, 'string.invalid'],
        [/"/, 'string', '@pop']
      ],
      multiBasic: [
        [/[^\\"]+/, 'string'],
        [/\\$/, 'string.escape'],
        [/\\(?:[btnfr"\\ \t]|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})/, 'string.escape'],
        [/\\./, 'string.invalid'],
        // Up to two quotes may stand right before the closing three
        [/"{3,5}/, 'string', '@pop'],
        [/"/, 'string']
      ],
      multiLiteral: [
        [/[^']+/, 'string'],
        [/'{3,5}/, 'string', '@pop'],
        [/'/, 'string']
      ]
    }
  };

  var CONFIG = {
    comments: { lineComment: '#' },
    brackets: [['[', ']'], ['{', '}']],
    autoClosingPairs: [
      { open: '[', close: ']' },
      { open: '{', close: '}' },
      { open: '"', close: '"', notIn: ['string', 'comment'] },
      { open: "'", close: "'", notIn: ['string', 'comment'] }
    ],
    surroundingPairs: [
      { open: '[', close: ']' },
      { open: '{', close: '}' },
      { open: '"', close: '"' },
      { open: "'", close: "'" }
    ]
  };

  // project.lock is TOML by its name (renderer.js languageOf); another
  // tool's .lock file is not claimed
  function register(AMonaco) {
    AMonaco.languages.register({ id: 'toml', extensions: ['.toml'], filenames: ['project.lock'],
      aliases: ['TOML', 'toml'] });
    AMonaco.languages.setMonarchTokensProvider('toml', MONARCH);
    AMonaco.languages.setLanguageConfiguration('toml', CONFIG);
  }

  return { register: register };
})();
