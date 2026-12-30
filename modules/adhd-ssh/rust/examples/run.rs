fn main() {
    println!("{}", adhd_ssh::run(&std::env::args().nth(1).expect("JSON request")));
}
