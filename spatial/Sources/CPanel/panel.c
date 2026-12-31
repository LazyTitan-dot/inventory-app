#include "CPanel.h"

__attribute__((import_module("spatial"), import_name("read")))
extern int32_t read_field(int32_t, uint8_t *, int32_t);
__attribute__((import_module("spatial"), import_name("act")))
extern void dispatch_action(int32_t);

int32_t panel_read(int32_t key, uint8_t *dst, int32_t capacity) {
    return read_field(key, dst, capacity);
}
void panel_action(int32_t id) { dispatch_action(id); }
