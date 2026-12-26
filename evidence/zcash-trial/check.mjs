// Pure receipt policy. The caller must first run the Rust recipient scan and note decryption.
// Testnet Ironwood only. This does not accept an Orchard/Sapling receipt by relabeling it.
export function classify(expected, note) {
  if (
    !note ||
    note.reorg !== false ||
    !['tip', 'mined', 'scanned'].every(
      (k) => Number.isSafeInteger(note[k]) && note[k] > 0,
    ) ||
    note.scanned < note.tip ||
    note.tip - note.mined + 1 < 10
  )
    return 'pending';
  if (
    note.network !== 'zcash-testnet' ||
    note.pool !== 'ironwood' ||
    !Number.isSafeInteger(note.index) ||
    note.index < 0 ||
    !/^[a-f0-9]{64}$/.test(note.txid) ||
    !/^[1-9][0-9]*$/.test(note.units) ||
    !/^utest1[a-z0-9]{30,300}$/.test(note.address)
  )
    return 'rejected';
  if (
    !expected ||
    !['txid', 'pool', 'index', 'address', 'units', 'memo'].every(
      (k) => expected[k] === note[k],
    )
  )
    return 'rejected';
  try {
    const { commitment, units } = JSON.parse(note.memo);
    if (!/^0x[a-f0-9]{64}$/i.test(commitment) || units !== note.units)
      return 'rejected';
  } catch {
    return 'rejected';
  }
  return 'verified';
}
