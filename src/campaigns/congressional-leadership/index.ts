import {research} from './research';
import esHouseShort from './templates/es/house/short';
import esHouseDetailed from './templates/es/house/detailed';
import esSenateShort from './templates/es/senate/short';
import esSenateDetailed from './templates/es/senate/detailed';
import type { Campaign } from '../../types';
import { details } from './details';
import { petitions } from './petitions';
import houseShort from './templates/house/short';
import houseDetailed from './templates/house/detailed';
import senateShort from './templates/senate/short';
import senateDetailed from './templates/senate/detailed';
export const congressionalLeadership: Campaign = {
    id: 'congressional-leadership',
    title: 'Congressional leadership',
    details,
    templates: {
        house: { short: houseShort, detailed: houseDetailed },
        senate: { short: senateShort, detailed: senateDetailed },
    },
    localizedTemplates: {es:{house:{short:esHouseShort, detailed:esHouseDetailed}, senate:{short:esSenateShort, detailed:esSenateDetailed}}},
    subject: 'Question about congressional leadership — {{officialName}}',
    signature: '\n\nSincerely,\n{{senderName}}\n{{senderCity}}, {{stateName}}',
    senderFallbacks: { name: '[Your name]', city: '[City]' },
    petitions,
    research,
};
