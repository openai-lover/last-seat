use std::fs;
use zcash_keys::keys::{UnifiedAddressRequest as Request, UnifiedSpendingKey as Key};
use zcash_protocol::consensus::TEST_NETWORK as NET;
fn key(role: &str) -> Key {
    let file = format!("private/{role}.bin");
    if !fs::exists(&file).unwrap() {
        let mut seed = [0u8; 32];
        getrandom::fill(&mut seed).unwrap();
        fs::File::create_new(&file).unwrap();
        fs::write(&file, seed).unwrap();
    }
    Key::from_seed(&NET, &fs::read(file).unwrap(), zip32::AccountId::ZERO).unwrap()
}
fn main() {
    std::panic::set_hook(Box::new(|_| eprintln!("Initialization halted.")));
    for role in ["merchant", "buyer"] {
        assert!(!fs::exists(format!("private/{role}.bin")).unwrap())
    }

    for role in ["merchant", "buyer"] {
        let key = key(role);
        let addr = key
            .to_unified_full_viewing_key()
            .default_address(Request::ORCHARD)
            .unwrap()
            .0
            .encode(&NET);
        assert!(addr.starts_with("utest1"));
        fs::write(format!("private/{role}.ua"), addr).unwrap();
    }
}
