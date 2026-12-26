use incrementalmerkletree::witness::IncrementalWitness;
use orchard::tree::MerkleHashOrchard;
use prost::Message;
use serde_json::{Value, json};
use std::{collections::HashMap, fs};
use zcash_client_backend::{
    TransferType, decrypt_transaction,
    proto::{compact_formats::CompactBlock, service::TreeState},
};
use zcash_keys::keys::{UnifiedAddressRequest as Request, UnifiedSpendingKey as Key};
use zcash_primitives::transaction::{
    Transaction,
    builder::{BuildConfig, Builder, BundlePadding},
    fees::zip317,
};
use zcash_protocol::{
    consensus::{BlockHeight, BranchId, TEST_NETWORK as NET},
    memo::MemoBytes,
    value::Zatoshis,
};
use zip32::Scope;
fn data(name: &str) -> Vec<u8> {
    fs::read(format!("private/{name}")).unwrap()
}
fn obj(name: &str) -> Value {
    serde_json::from_slice(&data(name)).unwrap()
}
fn key(role: &str) -> Key {
    let s = data(&format!("{role}.bin"));
    assert!(s.len() == 32);
    Key::from_seed(&NET, &s, zip32::AccountId::ZERO).unwrap()
}
fn store(name: &str, b: impl AsRef<[u8]>) {
    let path = format!("private/{name}");
    fs::File::create_new(&path).unwrap();
    fs::write(&path, b).unwrap()
}
fn main() {
    std::panic::set_hook(Box::new(|e| {
        eprintln!("Stopped at line {}", e.location().unwrap().line())
    }));
    let mode = std::env::args().nth(1).unwrap();
    if mode == "preflight" {
        let tx = Transaction::read(&data("candidate")[..], BranchId::Nu7).unwrap();
        assert!(
            tx.transparent_bundle().is_none()
                && tx.orchard_bundle().is_none()
                && tx.sapling_bundle().is_none()
        );
        let fvk = key("buyer").to_unified_full_viewing_key();
        let merchant = key("merchant").to_unified_full_viewing_key();
        let ua = fvk.default_address(Request::ORCHARD).unwrap().0;
        let h = BlockHeight::from_u32(obj("funded-obs")["end"].as_u64().unwrap() as u32);
        let buyer = decrypt_transaction(&NET, None, Some(h), &tx, &HashMap::from([(0, fvk)]));
        let sender = decrypt_transaction(&NET, None, Some(h), &tx, &HashMap::from([(0, merchant)]));
        assert!(buyer.ironwood_outputs().len() == 1 && sender.ironwood_outputs().len() == 2);
        let a = &buyer.ironwood_outputs()[0];
        let want = obj("refund");
        let units = fs::read_to_string("private/units")
            .unwrap()
            .trim()
            .to_owned();
        let memo = json!({"commitment":obj("order.json")["commitment"],"units":units}).to_string();
        let m = sender
            .ironwood_outputs()
            .iter()
            .find(|x| x.transfer_type() == TransferType::Outgoing)
            .unwrap();
        assert!(m.index() == a.index() && m.note() == a.note() && m.memo() == a.memo());
        assert!(
            a.transfer_type() == TransferType::Incoming
                && a.note().0.recipient() == *ua.orchard().unwrap()
        );
        assert!(
            a.note().0.value().inner().to_string() == units
                && a.memo().as_slice() == memo.as_bytes()
        );
        assert!(
            want["address"] == ua.encode(&NET)
                && want["txid"] == tx.txid().to_string()
                && want["index"] == a.index()
        );
        println!("Sender recovery and independent buyer preflight agree. Testnet only.");
        return;
    }
    let (kind, role) = match mode.as_str() {
        "check" | "build" => ("funded", "merchant"),
        "receive" | "nine" => ("refund", "buyer"),
        _ => panic!(),
    };
    let k = key(role);
    let fvk = k.to_unified_full_viewing_key();
    let ua = fvk.default_address(Request::ORCHARD).unwrap().0;
    let evidence = obj(&format!("{kind}-obs"));
    let start = evidence["start"].as_u64().unwrap();
    let end = evidence["end"].as_u64().unwrap();
    assert!(
        evidence["providers"] == 2
            && start >= 4465026
            && end >= start
            && end - start <= 9
            && end < 10000000
    );
    // A separate historical scan checks the actual ninth block and its own
    // two-provider tree snapshot. It never advances an incomplete receipt.
    let end = if mode == "nine" {
        assert!(end >= start + 8);
        start + 8
    } else {
        end
    };
    let h = BlockHeight::from_u32(start as u32);
    let tx = Transaction::read(
        &data(&format!("{kind}-tx"))[..],
        BranchId::for_height(&NET, h),
    )
    .unwrap();
    let txid = tx.txid().to_string();
    assert!(obj(kind)["txid"] == txid);
    let d = decrypt_transaction(&NET, Some(h), None, &tx, &HashMap::from([(0, fvk.clone())]));
    let list = d.ironwood_outputs();
    println!(
        "{} Ironwood outputs decrypted, {} Orchard, {} Sapling",
        list.len(),
        d.orchard_outputs().len(),
        d.sapling_outputs().len()
    );
    assert!(list.len() == 1 && list[0].transfer_type() == TransferType::Incoming);
    let o = &list[0];
    let note = o.note().0;
    assert!(note.recipient() == *ua.orchard().unwrap());
    let tree_at = |n| {
        let ts = TreeState::decode(&data(&format!("{kind}-tree{n}"))[..]).unwrap();
        assert!(ts.height == n && ts.network == "test");
        ts
    };
    let before = tree_at(start - 1);
    let mut tree = before.ironwood_tree().unwrap();
    let mut path: Option<IncrementalWitness<MerkleHashOrchard, 32>> = None;
    use zcash_client_backend::scanning::{ScanningKeys, SpendIdentifiers, scan_block};
    let mut unrelated = [0u8; 32];
    getrandom::fill(&mut unrelated).unwrap();
    let wrong = Key::from_seed(&NET, &unrelated, zip32::AccountId::ZERO)
        .unwrap()
        .to_unified_full_viewing_key();
    let scans = ScanningKeys::from_account_ufvks([(1u32, fvk.clone()), (2u32, wrong)]);
    let mut prior = None;
    let mut found = Vec::new();
    let mut prev = hex::decode(before.hash).unwrap();
    prev.reverse();
    for i in start..=end {
        let b = CompactBlock::decode(&data(&format!("{kind}-block{i}"))[..]).unwrap();
        let scan = scan_block::<_, _, _, std::convert::Infallible>(
            &NET,
            b.clone(),
            &scans,
            &SpendIdentifiers::empty(),
            prior.as_ref(),
        )
        .unwrap();
        prior = Some(scan.to_block_metadata());
        for wt in scan.transactions() {
            for output in wt.ironwood_outputs() {
                assert!(*output.account_id() == 1);
                if wt.txid() == tx.txid() {
                    assert!(
                        output.index() == o.index()
                            && !output.is_change()
                            && output.note() == o.note()
                    );
                    found.push(output.note_commitment_tree_position());
                }
            }
        }
        assert!(i == b.height && b.prev_hash == prev);
        prev = b.hash;
        for t in b.vtx {
            for (j, act) in t.ironwood_actions.iter().enumerate() {
                let cmx = act.cmx().unwrap();
                let node = MerkleHashOrchard::from_cmx(&cmx);
                tree.append(node).unwrap();
                if let Some(w) = path.as_mut() {
                    w.append(node).unwrap()
                }
                if t.txid == tx.txid().as_ref().to_vec() && j == o.index() {
                    assert!(path.is_none() && cmx == note.commitment().into());
                    path = IncrementalWitness::from_tree(tree.clone());
                }
            }
        }
    }
    let after = tree_at(end);
    prev.reverse();
    assert!(
        hex::encode(prev) == after.hash && after.ironwood_tree().unwrap().root() == tree.root()
    );
    let path = path.unwrap();
    assert!(path.root() == tree.root());
    assert!(found.len() == 1 && found[0] == path.witnessed_position());
    println!("Compact wallet scan, full note, position and unrelated-wallet rejection agree.");
    println!(
        "Incoming address and Ironwood witness match the cross-checked tree. Depth {}",
        end - start + 1
    );
    if mode == "check" {
        return;
    }
    let units = fs::read_to_string("private/units")
        .unwrap()
        .trim()
        .parse::<u64>()
        .unwrap();
    let c = obj("order.json")["commitment"].as_str().unwrap().to_owned();
    assert!(c.len() == 66 && c.starts_with("0x") && hex::decode(&c[2..]).unwrap().len() == 32);
    let reference = json!({"commitment":c,"units":units.to_string()}).to_string();
    let memo = MemoBytes::from_bytes(reference.as_bytes()).unwrap();
    if mode == "receive" || mode == "nine" {
        assert!(
            tx.transparent_bundle().is_none()
                && tx.orchard_bundle().is_none()
                && tx.sapling_bundle().is_none()
        );
        let want = obj("refund");
        let actual = json!({"network":"zcash-testnet","txid":txid,"pool":"ironwood","index":o.index(),"address":ua.encode(&NET),"units":note.value().inner().to_string(),"memo":std::str::from_utf8(o.memo().as_slice()).unwrap(),"mined":start,"tip":end,"scanned":end,"reorg":false});
        for field in ["txid", "pool", "index", "address", "units", "memo"] {
            assert!(want[field] == actual[field])
        }
        assert!(note.value().inner() == units && *o.memo() == memo);
        fs::write(
            if mode == "nine" {
                "private/receipt-nine.json"
            } else {
                "private/receipt.json"
            },
            json!({"expected":want,"observed":actual}).to_string(),
        )
        .unwrap();
        println!("Independent buyer decryption, memo, net value and intended receiver matched.");
        return;
    }
    assert!(!fs::exists("private/refund").unwrap() && units > 0 && units < note.value().inner());
    let target = BlockHeight::from_u32((end + 1) as u32);
    let buyer = key("buyer")
        .to_unified_full_viewing_key()
        .default_address(Request::ORCHARD)
        .unwrap()
        .0;
    assert!(buyer != ua);
    let merchant = fvk.orchard().unwrap();
    let mut b = Builder::new(
        NET,
        target,
        BuildConfig::Standard {
            ironwood_anchor: Some(tree.root().into()),
            orchard_anchor: None,
            sapling_anchor: None,
            ironwood_padding: BundlePadding::DEFAULT,
            orchard_padding: BundlePadding::DEFAULT,
        },
    );
    b.add_ironwood_spend::<()>(merchant.clone(), note, path.path().unwrap().into())
        .unwrap();
    b.add_ironwood_output::<()>(
        Some(merchant.to_ovk(Scope::External)),
        *buyer.orchard().unwrap(),
        Zatoshis::from_u64(units).unwrap(),
        memo,
    )
    .unwrap();
    let fees = zip317::FeeRule::standard();
    let fee = u64::from(b.get_fee(&fees).unwrap());
    assert!(fee > 0 && fee <= 10000);
    let change = note.value().inner().checked_sub(units + fee).unwrap();
    b.add_ironwood_output::<()>(
        Some(merchant.to_ovk(Scope::Internal)),
        merchant.address_at(0u32, Scope::Internal),
        Zatoshis::from_u64(change).unwrap(),
        MemoBytes::empty(),
    )
    .unwrap();
    assert!(u64::from(b.get_fee(&fees).unwrap()) == fee);
    println!("Generating standard Ironwood proof, no transparent transfers.");
    let p = zcash_proofs::prover::LocalTxProver::bundled();
    let r = b
        .build(
            &transparent::builder::TransparentSigningSet::new(),
            &transparent::builder::NoPqKeys,
            &[],
            &[k.orchard().unwrap().into()],
            rand::rng(),
            &p,
            &p,
            &fees,
        )
        .unwrap();
    let tx = r.transaction();
    assert!(
        tx.transparent_bundle().is_none()
            && tx.sapling_bundle().is_none()
            && tx.orchard_bundle().is_none()
            && tx.ironwood_bundle().is_some()
    );
    let mut raw = Vec::new();
    tx.write(&mut raw).unwrap();
    let want = json!({"txid":tx.txid().to_string(),"pool":"ironwood","index":r.ironwood_meta().output_action_index(0).unwrap(),"address":buyer.encode(&NET),"units":units.to_string(),"memo":reference});
    store("candidate", raw);
    store("refund", want.to_string());
    println!("Signed testnet-only candidate prepared. Not broadcast.")
}
