#include <linux/module.h>
#include <linux/export-internal.h>
#include <linux/compiler.h>

MODULE_INFO(name, KBUILD_MODNAME);

__visible struct module __this_module
__section(".gnu.linkonce.this_module") = {
	.name = KBUILD_MODNAME,
	.init = init_module,
#ifdef CONFIG_MODULE_UNLOAD
	.exit = cleanup_module,
#endif
	.arch = MODULE_ARCH_INIT,
};



static const struct modversion_info ____versions[]
__used __section("__versions") = {
	{ 0xe4de56b4, "__ubsan_handle_load_invalid_value" },
	{ 0x9dd4105e, "free_irq" },
	{ 0xf46d5bf3, "mutex_lock" },
	{ 0xf46d5bf3, "mutex_unlock" },
	{ 0x5539760a, "module_put" },
	{ 0xc5cb7f3b, "pci_clear_master" },
	{ 0x092a35a2, "_copy_from_user" },
	{ 0x4a7bd1cf, "pci_get_device" },
	{ 0x092a35a2, "_copy_to_user" },
	{ 0xd272d446, "__stack_chk_fail" },
	{ 0xefbce01e, "pci_get_domain_bus_and_slot" },
	{ 0x6c0dfe1a, "const_pcpu_hot" },
	{ 0x5ccfed25, "autoremove_wake_function" },
	{ 0xc87f4bab, "finish_wait" },
	{ 0x0d1b9332, "prepare_to_wait" },
	{ 0xd272d446, "schedule" },
	{ 0x8e3336dd, "enable_irq" },
	{ 0xbd03ed67, "random_kmalloc_seed" },
	{ 0xa62b1cc9, "kmalloc_caches" },
	{ 0xd1f07d8f, "__kmalloc_cache_noprof" },
	{ 0x95f90f0a, "try_module_get" },
	{ 0x78de09ff, "pci_try_set_mwi" },
	{ 0x47650a06, "dma_set_mask" },
	{ 0x47650a06, "dma_set_coherent_mask" },
	{ 0xc5cb7f3b, "pci_set_master" },
	{ 0x2546fbf4, "pci_enable_msi" },
	{ 0x888b8f57, "strcmp" },
	{ 0x17545440, "strstr" },
	{ 0x78de09ff, "pci_enable_device_mem" },
	{ 0x78de09ff, "pci_save_state" },
	{ 0xa1ddf4ac, "pci_request_regions" },
	{ 0x78de09ff, "pci_enable_device" },
	{ 0x5403c125, "__init_waitqueue_head" },
	{ 0x9126ce86, "request_threaded_irq" },
	{ 0xe7a4e595, "irq_get_irq_data" },
	{ 0xc4c933d6, "irq_set_affinity" },
	{ 0xa59da3c0, "down_write" },
	{ 0xa59da3c0, "up_write" },
	{ 0x7954998b, "dma_alloc_attrs" },
	{ 0x27683a56, "memset" },
	{ 0xc4b4896d, "dma_mmap_attrs" },
	{ 0x6bded543, "get_free_pages_noprof" },
	{ 0xb1ad3f2f, "boot_cpu_data" },
	{ 0x25ffc95c, "remap_pfn_range" },
	{ 0x84f07bf7, "cachemode2protval" },
	{ 0x3c98aa3c, "__register_chrdev" },
	{ 0xfb3de43c, "class_create" },
	{ 0x773c4019, "device_create" },
	{ 0x2cf3afc3, "__pci_register_driver" },
	{ 0x89258034, "device_destroy" },
	{ 0x7c77f2d5, "class_destroy" },
	{ 0x52b15b3b, "__unregister_chrdev" },
	{ 0x2d01af44, "pci_unregister_driver" },
	{ 0xc368a5e1, "param_ops_int" },
	{ 0xc368a5e1, "param_ops_charp" },
	{ 0xd272d446, "__fentry__" },
	{ 0xcb8b6ec6, "kfree" },
	{ 0x5a221064, "pci_disable_msi" },
	{ 0xd188c0bb, "pci_release_regions" },
	{ 0xc5cb7f3b, "pci_disable_device" },
	{ 0xe8213e80, "_printk" },
	{ 0xd272d446, "__x86_return_thunk" },
	{ 0x90a48d82, "__ubsan_handle_out_of_bounds" },
	{ 0xbd03ed67, "phys_base" },
	{ 0xbd03ed67, "page_offset_base" },
	{ 0xbd03ed67, "vmemmap_base" },
	{ 0x02e1dca7, "free_pages" },
	{ 0x1cb3f009, "dma_free_attrs" },
	{ 0x16ab4215, "__wake_up" },
	{ 0x8e3336dd, "disable_irq_nosync" },
	{ 0xab006604, "module_layout" },
};

static const u32 ____version_ext_crcs[]
__used __section("__version_ext_crcs") = {
	0xe4de56b4,
	0x9dd4105e,
	0xf46d5bf3,
	0xf46d5bf3,
	0x5539760a,
	0xc5cb7f3b,
	0x092a35a2,
	0x4a7bd1cf,
	0x092a35a2,
	0xd272d446,
	0xefbce01e,
	0x6c0dfe1a,
	0x5ccfed25,
	0xc87f4bab,
	0x0d1b9332,
	0xd272d446,
	0x8e3336dd,
	0xbd03ed67,
	0xa62b1cc9,
	0xd1f07d8f,
	0x95f90f0a,
	0x78de09ff,
	0x47650a06,
	0x47650a06,
	0xc5cb7f3b,
	0x2546fbf4,
	0x888b8f57,
	0x17545440,
	0x78de09ff,
	0x78de09ff,
	0xa1ddf4ac,
	0x78de09ff,
	0x5403c125,
	0x9126ce86,
	0xe7a4e595,
	0xc4c933d6,
	0xa59da3c0,
	0xa59da3c0,
	0x7954998b,
	0x27683a56,
	0xc4b4896d,
	0x6bded543,
	0xb1ad3f2f,
	0x25ffc95c,
	0x84f07bf7,
	0x3c98aa3c,
	0xfb3de43c,
	0x773c4019,
	0x2cf3afc3,
	0x89258034,
	0x7c77f2d5,
	0x52b15b3b,
	0x2d01af44,
	0xc368a5e1,
	0xc368a5e1,
	0xd272d446,
	0xcb8b6ec6,
	0x5a221064,
	0xd188c0bb,
	0xc5cb7f3b,
	0xe8213e80,
	0xd272d446,
	0x90a48d82,
	0xbd03ed67,
	0xbd03ed67,
	0xbd03ed67,
	0x02e1dca7,
	0x1cb3f009,
	0x16ab4215,
	0x8e3336dd,
	0xab006604,
};
static const char ____version_ext_names[]
__used __section("__version_ext_names") =
	"__ubsan_handle_load_invalid_value\0"
	"free_irq\0"
	"mutex_lock\0"
	"mutex_unlock\0"
	"module_put\0"
	"pci_clear_master\0"
	"_copy_from_user\0"
	"pci_get_device\0"
	"_copy_to_user\0"
	"__stack_chk_fail\0"
	"pci_get_domain_bus_and_slot\0"
	"const_pcpu_hot\0"
	"autoremove_wake_function\0"
	"finish_wait\0"
	"prepare_to_wait\0"
	"schedule\0"
	"enable_irq\0"
	"random_kmalloc_seed\0"
	"kmalloc_caches\0"
	"__kmalloc_cache_noprof\0"
	"try_module_get\0"
	"pci_try_set_mwi\0"
	"dma_set_mask\0"
	"dma_set_coherent_mask\0"
	"pci_set_master\0"
	"pci_enable_msi\0"
	"strcmp\0"
	"strstr\0"
	"pci_enable_device_mem\0"
	"pci_save_state\0"
	"pci_request_regions\0"
	"pci_enable_device\0"
	"__init_waitqueue_head\0"
	"request_threaded_irq\0"
	"irq_get_irq_data\0"
	"irq_set_affinity\0"
	"down_write\0"
	"up_write\0"
	"dma_alloc_attrs\0"
	"memset\0"
	"dma_mmap_attrs\0"
	"get_free_pages_noprof\0"
	"boot_cpu_data\0"
	"remap_pfn_range\0"
	"cachemode2protval\0"
	"__register_chrdev\0"
	"class_create\0"
	"device_create\0"
	"__pci_register_driver\0"
	"device_destroy\0"
	"class_destroy\0"
	"__unregister_chrdev\0"
	"pci_unregister_driver\0"
	"param_ops_int\0"
	"param_ops_charp\0"
	"__fentry__\0"
	"kfree\0"
	"pci_disable_msi\0"
	"pci_release_regions\0"
	"pci_disable_device\0"
	"_printk\0"
	"__x86_return_thunk\0"
	"__ubsan_handle_out_of_bounds\0"
	"phys_base\0"
	"page_offset_base\0"
	"vmemmap_base\0"
	"free_pages\0"
	"dma_free_attrs\0"
	"__wake_up\0"
	"disable_irq_nosync\0"
	"module_layout\0"
;

MODULE_INFO(depends, "");

MODULE_ALIAS("pci:v*d*sv*sd*bc02sc00i*");
MODULE_ALIAS("pci:v000015ECd*sv*sd*bc*sc*i*");

MODULE_INFO(srcversion, "B2568B825C1C637CDC6A2C3");
