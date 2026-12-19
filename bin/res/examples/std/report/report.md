{{!--
  Adam™ Programming Language

  Copyright © 2026-present tinyBigGAMES™ LLC
  All Rights Reserved.

  https://adamlang.org

  SPDX-License-Identifier: MPL-2.0

  This Source Code Form is subject to the terms of the
  Mozilla Public License, v. 2.0. If a copy of the MPL
  was not distributed with this file, You can obtain one
  at https://mozilla.org/MPL/2.0/.
-------------------------------------------------------------------------------
  report.md - the Markdown look of report.adam's season report. A .md
  template is a Markdown one: every value is escaped for Markdown (a < or
  a * in a name stays text), and the image helper writes ![alt](src).
  report-howto.html explains every tag.
--}}
# {{title}}

{{image logo_name alt="Adam"}}

{{totals.pilots}} pilots flew {{totals.deliveries}} deliveries over {{totals.distance | fixed 1}} light years and were paid {{totals.credits | credits}}.

## Standings

| # | Pilot | Ship | Deliveries | Light years | On time | Credits |
|---|-------|------|-----------:|------------:|---------|--------:|
{{#each pilots}}
| {{rank}} | {{#if @first}}**{{name}}**{{else}}{{name}}{{/if}} | {{ship}} | {{deliveries}} | {{distance | fixed 1}} | `{{bar on_time}}` {{on_time_pct}}% | {{credits | credits}} |
{{/each}}
| | **All pilots** | | {{totals.deliveries}} | {{totals.distance | fixed 1}} | {{totals.on_time_pct}}% on average | {{totals.credits | credits}} |

## Incidents

{{#each incidents}}
- {{this}}
{{else}}
None this season.
{{/each}}
{{#if note}}

*{{note}}*
{{/if}}

Written by {{made_by}} from report.md.
