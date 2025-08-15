
export function parseDuration(durationStr: string): number {
    const regex = /^(\d+)(s|m|h)$/;
    const match = durationStr.match(regex);
    if (match === null) {
        throw Error('invalid duration string');
    }
    const n = Number(match[1]);
    let unit;
    const unitStr = match[2];
    if (unitStr === undefined) {
        throw Error('invalid duration string');
    }
    switch (unitStr) {
        case 's':
            unit = 1000;
            break;
        case 'm':
            unit = 60 * 1000;
            break;
        case 'h':
            unit = 60 * 60 * 1000;
            break;
        default:
            throw Error('invalid duration string');
    };
    return n * unit;
}
