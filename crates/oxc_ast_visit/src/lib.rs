mod generated {
    pub mod scopes_collector;
    #[cfg(feature = "serialize")]
    mod utf8_to_utf16_converter;
    pub mod visit;
    pub mod visit_js;
    pub mod visit_js_mut;
    pub mod visit_mut;
}

#[doc(hidden)]
pub use generated::scopes_collector::ChildScopeCollector;
pub use generated::{visit::*, visit_js::*, visit_js_mut::*, visit_mut::*};

#[cfg(feature = "serialize")]
pub mod utf8_to_utf16;
