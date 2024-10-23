pub mod axes;
pub mod groups;
pub mod cameras;
pub mod conveyors;
pub mod parts;

pub fn str_to_usize(str: &str) -> usize {
    usize::from_str_radix(str, 10).unwrap()
}