//! Runs one host.git request: cargo run --example git -- <base folder> '<json>'
fn main() {
    let mut args = std::env::args().skip(1);
    let (base, request) = (args.next().expect("base"), args.next().expect("request"));
    println!("{}", adhd_ssh::git::run(&base, &request));
}
