import { PromotionTypesDetails } from '@/api-queries/promotions';

export const PROMOTIONS_TYPES: PromotionTypesDetails[] = [
    { name: 'Simple Price', id: 'SP', code: 'SP' },

    { name: 'Buy 1 Get 1', id: 'B1G1', code: 'B1G1' },
    { name: 'Buy 1 Get Discount % Each', id: 'B1GDP', code: 'B1GDP' },
    { name: 'Buy 1 Get Discount Value Each', id: 'B1GDV', code: 'B1GDV' },
    { name: 'Buy 1 For Rand Value', id: 'B1FRV', code: 'B1FRV' },

    { name: 'Buy ItemA Get ItemB', id: 'BIAGIB', code: 'BIAGIB' },
    { name: 'Buy Any Get Any', id: 'BAGA', code: 'BAGA' },

    { name: 'Buy ItemA Get Discount % On ItemB', id: 'BIAGDPB', code: 'BIAGDPB' },
    { name: 'Buy ItemA Get Discount % On Total', id: 'BIAGDPT', code: 'BIAGDPT' },
    { name: 'Buy ItemA Get Discount Value On Total', id: 'BIAGDVT', code: 'BIAGDVT' },

    { name: 'Spend Rand Value Get Discount Value On Total', id: 'SRVGDVT', code: 'SRVGDVT' },
    { name: 'Spend Rand Value Get Discount % On Total', id: 'SRVGDP', code: 'SRVGDP' },
    { name: 'Spend Rand Value Get ItemA', id: 'SRVGIA', code: 'SRVGIA' },

    { name: 'Buy Group For Rand Value', id: 'BGFRV', code: 'BGFRV' },
    { name: 'Buy Group Get Discount % On Group Items', id: 'BGGDPGI', code: 'BGGDPGI' },
    { name: 'Buy Group Get Discount Value On Group Items', id: 'BGGDVGI', code: 'BGGDVGI' },

    { name: 'Buy Minimum For', id: 'BMF', code: 'BMF' },

    { name: 'Buy From Multiple Groups Get Rand Discount', id: 'BMMGGRD', code: 'BMMGGRD' },
    { name: 'Buy From Multiple Groups Get % Discount', id: 'BMMGGPD', code: 'BMMGGPD' },

    { name: 'Buy Item And Get A Voucher', id: 'BIAGV', code: 'BIAGV' },

    { name: 'Buy X And Get Cheapest Free', id: 'BXGCF', code: 'BXGCF' },

    { name: 'Buy Any For Rand Value', id: 'BAFRV', code: 'BAFRV' },

    { name: 'Spend Total Value Get Discount Amount', id: 'STVGDA', code: 'STVGDA' },
    { name: 'Spend Total Value Get Discount Percentage', id: 'STVGDP', code: 'STVGDP' },

    { name: 'Buy From Multiple Groups Pay Rand Value', id: 'BMMGPRV', code: 'BMMGPRV' },

    { name: 'Buy Groups Get Any (Discount Value)', id: 'BGGADV', code: 'BGGADV' },
    { name: 'Buy Groups Get Any (Pay Price)', id: 'BGGAPP', code: 'BGGAPP' },
    { name: 'Buy Groups Get Any (Percentage)', id: 'BGGAP', code: 'BGGAP' },
];
