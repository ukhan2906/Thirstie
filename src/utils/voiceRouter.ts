import type { ContainerPreset, DrinkType, Member, VolumeUnit } from '../types/hydration';
import { ozToMl } from './hydrationLogic';

export type VoiceActionType = 'log_water' | 'query_intake' | 'undo_last' | 'unknown';

export interface ParsedVoiceCommand {
  action: VoiceActionType;
  rawInput: string;
  deepLinkUri: string;
  memberId: string | null;
  memberName: string | null;
  amountMl: number | null;
  displayUnit: VolumeUnit;
  drinkType: DrinkType;
  containerLabel: string;
  confidence: 'high' | 'medium' | 'low';
  errorMessage?: string;
}

const CONTAINER_SYNONYMS: Array<{ pattern: RegExp; defaultLabel: string; fallbackMl: number }> = [
  { pattern: /\b(?:kids?\s*cups?)\b/i, defaultLabel: 'Kids Cup', fallbackMl: 150 },
  { pattern: /\b(?:hydro\s*flasks?|flasks?)\b/i, defaultLabel: 'Hydro Flask', fallbackMl: 950 },
  { pattern: /\b(?:bottles?)\b/i, defaultLabel: 'Bottle', fallbackMl: 500 },
  { pattern: /\b(?:glass(?:es)?|cups?|mugs?)\b/i, defaultLabel: 'Glass', fallbackMl: 250 },
];

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  half: 0.5,
};

function detectDrinkType(text: string): DrinkType {
  const lower = text.toLowerCase();
  if (/\b(electrolytes?|sports?\s*drink)\b/.test(lower)) return 'electrolytes';
  if (/\b(sparkling|seltzer|soda\s*water|fizzy)\b/.test(lower)) return 'sparkling';
  if (/\b(tea|chamomile|herbal|matcha)\b/.test(lower)) return 'tea';
  if (/\b(coffee|espresso|latte)\b/.test(lower)) return 'coffee';
  return 'water';
}

function findTargetMember(
  text: string,
  members: Member[],
  defaultMemberId: string
): { member: Member | null; matchedExplicitly: boolean } {
  const activeMembers = members.filter((m) => !m.archived);
  const lower = text.toLowerCase();

  // Check explicit "for me" / "my"
  if (/\b(for\s+me|my\s+last|have\s+i\s+had)\b/i.test(lower)) {
    const self = activeMembers.find((m) => m.id === defaultMemberId) ?? activeMembers[0] ?? null;
    return { member: self, matchedExplicitly: true };
  }

  // Try matching any member's name cleanly
  for (const member of activeMembers) {
    const escaped = member.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(text)) {
      return { member, matchedExplicitly: true };
    }
  }

  const fallback = activeMembers.find((m) => m.id === defaultMemberId) ?? activeMembers[0] ?? null;
  return { member: fallback, matchedExplicitly: false };
}

export function parseDeepLinkUri(
  uri: string,
  members: Member[],
  defaultMemberId: string
): ParsedVoiceCommand {
  try {
    const normalized = uri.trim();
    const withoutScheme = normalized.replace(/^thirstie:\/\//i, '');
    const [routePart, queryPart = ''] = withoutScheme.split('?');
    const route = routePart.toLowerCase();
    const params = new URLSearchParams(queryPart);

    const activeMembers = members.filter((m) => !m.archived);
    const memberParam = params.get('member')?.toLowerCase() ?? '';
    const member =
      activeMembers.find(
        (m) => m.id.toLowerCase() === memberParam || m.name.toLowerCase() === memberParam
      ) ??
      activeMembers.find((m) => m.id === defaultMemberId) ??
      activeMembers[0] ??
      null;

    if (route === 'undo-last') {
      return {
        action: 'undo_last',
        rawInput: uri,
        deepLinkUri: `thirstie://undo-last?member=${encodeURIComponent(member?.name.toLowerCase() ?? 'me')}`,
        memberId: member?.id ?? null,
        memberName: member?.name ?? null,
        amountMl: null,
        displayUnit: member?.unit ?? 'ml',
        drinkType: 'water',
        containerLabel: 'Undo',
        confidence: 'high',
      };
    }

    if (route === 'query-intake') {
      return {
        action: 'query_intake',
        rawInput: uri,
        deepLinkUri: `thirstie://query-intake?member=${encodeURIComponent(member?.name.toLowerCase() ?? 'me')}`,
        memberId: member?.id ?? null,
        memberName: member?.name ?? null,
        amountMl: null,
        displayUnit: member?.unit ?? 'ml',
        drinkType: 'water',
        containerLabel: 'Query',
        confidence: 'high',
      };
    }

    if (route === 'log-water') {
      const rawAmount = Number(params.get('amount'));
      const unitParam = (params.get('unit')?.toLowerCase() === 'oz' ? 'oz' : 'ml') as VolumeUnit;
      const drinkParam = (params.get('drink')?.toLowerCase() ?? 'water') as DrinkType;
      const drinkType: DrinkType = ['water', 'sparkling', 'tea', 'coffee', 'electrolytes'].includes(
        drinkParam
      )
        ? drinkParam
        : 'water';

      if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
        return {
          action: 'unknown',
          rawInput: uri,
          deepLinkUri: uri,
          memberId: member?.id ?? null,
          memberName: member?.name ?? null,
          amountMl: null,
          displayUnit: unitParam,
          drinkType,
          containerLabel: 'Custom',
          confidence: 'low',
          errorMessage: 'Deep link amount must be a positive number.',
        };
      }

      const amountMl = unitParam === 'oz' ? ozToMl(rawAmount) : Math.round(rawAmount);
      return {
        action: 'log_water',
        rawInput: uri,
        deepLinkUri: `thirstie://log-water?member=${encodeURIComponent(
          member?.name.toLowerCase() ?? 'me'
        )}&amount=${rawAmount}&unit=${unitParam}&drink=${drinkType}`,
        memberId: member?.id ?? null,
        memberName: member?.name ?? null,
        amountMl,
        displayUnit: unitParam,
        drinkType,
        containerLabel: params.get('container') || 'Voice Log',
        confidence: 'high',
      };
    }
  } catch {
    // Fall through to unknown
  }

  return {
    action: 'unknown',
    rawInput: uri,
    deepLinkUri: uri,
    memberId: null,
    memberName: null,
    amountMl: null,
    displayUnit: 'ml',
    drinkType: 'water',
    containerLabel: '',
    confidence: 'low',
    errorMessage: 'Unrecognized Thirstie deep-link route.',
  };
}

/**
 * Shared Headless Voice Command Router:
 * Translates Siri App Intents, Google Assistant App Actions, and typed voice phrases
 * into a single canonical thirstie:// deep link + structured command payload.
 */
export function parseVoicePhrase(
  phrase: string,
  members: Member[],
  containers: ContainerPreset[],
  defaultMemberId: string
): ParsedVoiceCommand {
  const cleaned = phrase.trim();
  if (!cleaned) {
    return {
      action: 'unknown',
      rawInput: phrase,
      deepLinkUri: '',
      memberId: null,
      memberName: null,
      amountMl: null,
      displayUnit: 'ml',
      drinkType: 'water',
      containerLabel: '',
      confidence: 'low',
      errorMessage: 'Say or enter a phrase like "Log 1 glass of water for Maya".',
    };
  }

  if (/^thirstie:\/\//i.test(cleaned)) {
    return parseDeepLinkUri(cleaned, members, defaultMemberId);
  }

  const { member } = findTargetMember(cleaned, members, defaultMemberId);
  const memberSlug = member ? member.name.toLowerCase() : 'me';

  // 1. Undo command
  if (/\b(undo|remove|delete|cancel)\b.*\b(last|recent|water|log|drink)\b/i.test(cleaned)) {
    return {
      action: 'undo_last',
      rawInput: cleaned,
      deepLinkUri: `thirstie://undo-last?member=${encodeURIComponent(memberSlug)}`,
      memberId: member?.id ?? null,
      memberName: member?.name ?? null,
      amountMl: null,
      displayUnit: member?.unit ?? 'ml',
      drinkType: 'water',
      containerLabel: 'Undo',
      confidence: 'high',
    };
  }

  // 2. Query intake command
  if (
    /\b(how\s+much|what(?:'s|\s+is)|check|status|progress)\b/i.test(cleaned) &&
    /\b(water|had|drank|intake|today|goal|left)\b/i.test(cleaned)
  ) {
    return {
      action: 'query_intake',
      rawInput: cleaned,
      deepLinkUri: `thirstie://query-intake?member=${encodeURIComponent(memberSlug)}`,
      memberId: member?.id ?? null,
      memberName: member?.name ?? null,
      amountMl: null,
      displayUnit: member?.unit ?? 'ml',
      drinkType: 'water',
      containerLabel: 'Query',
      confidence: 'high',
    };
  }

  // 3. Log water command (explicit volume in ml / oz / L OR container count)
  const drinkType = detectDrinkType(cleaned);

  // Explicit numeric + unit: "500ml", "12 oz", "0.5 l", "1.5 liters"
  const unitMatch = cleaned.match(
    /(\d+(?:\.\d+)?)\s*(ml|milliliters?|millilitres?|oz|fl\.?\s*oz|ounces?|l|liters?|litres?)\b/i
  );

  if (unitMatch) {
    const qty = parseFloat(unitMatch[1]);
    const rawUnit = unitMatch[2].toLowerCase();
    let amountMl: number;
    let displayUnit: VolumeUnit = 'ml';
    let uriAmount: number = qty;

    if (rawUnit.startsWith('oz') || rawUnit.startsWith('fl') || rawUnit.startsWith('ounce')) {
      displayUnit = 'oz';
      amountMl = ozToMl(qty);
      uriAmount = qty;
    } else if (rawUnit === 'l' || rawUnit.startsWith('liter') || rawUnit.startsWith('litre')) {
      displayUnit = 'ml';
      amountMl = Math.round(qty * 1000);
      uriAmount = amountMl;
    } else {
      displayUnit = 'ml';
      amountMl = Math.round(qty);
      uriAmount = amountMl;
    }

    if (amountMl > 0 && amountMl <= 5000) {
      return {
        action: 'log_water',
        rawInput: cleaned,
        deepLinkUri: `thirstie://log-water?member=${encodeURIComponent(
          memberSlug
        )}&amount=${uriAmount}&unit=${displayUnit}&drink=${drinkType}`,
        memberId: member?.id ?? null,
        memberName: member?.name ?? null,
        amountMl,
        displayUnit,
        drinkType,
        containerLabel: 'Voice Log',
        confidence: 'high',
      };
    }
  }

  // Container preset match: "Log 1 glass of water", "Add 2 kids cups for Noah", "a bottle"
  for (const synonym of CONTAINER_SYNONYMS) {
    if (synonym.pattern.test(cleaned)) {
      const qtyRegex = new RegExp(
        `(\\d+(?:\\.\\d+)?|a|an|one|two|three|four|half)\\s+(?:[a-z]+\\s+)?${synonym.pattern.source}`,
        'i'
      );
      const qtyMatch = cleaned.match(qtyRegex);
      let multiplier = 1;
      if (qtyMatch) {
        const token = qtyMatch[1].toLowerCase();
        multiplier = NUMBER_WORDS[token] ?? (parseFloat(token) || 1);
      }

      const matchedPreset = containers.find(
        (c) => c.label.toLowerCase() === synonym.defaultLabel.toLowerCase()
      );
      const unitMl = matchedPreset?.amountMl ?? synonym.fallbackMl;
      const amountMl = Math.round(unitMl * multiplier);

      return {
        action: 'log_water',
        rawInput: cleaned,
        deepLinkUri: `thirstie://log-water?member=${encodeURIComponent(
          memberSlug
        )}&amount=${amountMl}&unit=ml&drink=${drinkType}&container=${encodeURIComponent(
          matchedPreset?.label ?? synonym.defaultLabel
        )}`,
        memberId: member?.id ?? null,
        memberName: member?.name ?? null,
        amountMl,
        displayUnit: member?.unit ?? 'ml',
        drinkType,
        containerLabel: matchedPreset?.label ?? synonym.defaultLabel,
        confidence: 'high',
      };
    }
  }

  return {
    action: 'unknown',
    rawInput: cleaned,
    deepLinkUri: '',
    memberId: member?.id ?? null,
    memberName: member?.name ?? null,
    amountMl: null,
    displayUnit: member?.unit ?? 'ml',
    drinkType,
    containerLabel: '',
    confidence: 'low',
    errorMessage:
      'Could not detect an amount or action. Try "Add 500ml for me", "Log 1 glass for Maya", or "How much water has Noah had today?"',
  };
}
