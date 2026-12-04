/* adam.h - the C interface of the Adam dll adam, written by adam: do not edit */

#ifndef __adam_adam_h
#define __adam_adam_h

#include <stddef.h>
#include <stdint.h>
#include <stdbool.h>

#ifndef __adam_c_header
#define __adam_c_header
#ifdef __cplusplus
#define __adam_static_assert static_assert
#define __adam_alignof alignof
#define __adam_alignas alignas
#define __adam_noreturn [[noreturn]]
#else
#define __adam_static_assert _Static_assert
#define __adam_alignof _Alignof
#define __adam_alignas _Alignas
#define __adam_noreturn _Noreturn
#endif
#ifdef _WIN32
#define __adam_dllimport __declspec(dllimport)
#else
#define __adam_dllimport
#endif
#endif

#ifdef __cplusplus
extern "C" {
#endif

extern __adam_dllimport bool adam_init(void);
extern __adam_dllimport void adam_shutdown(void);
extern __adam_dllimport int64_t adam_context_new(void);
extern __adam_dllimport void adam_context_free(int64_t AContext);
extern __adam_dllimport void adam_context_add_module_path(int64_t AContext, const char *APath);
extern __adam_dllimport void adam_context_add_symbol(int64_t AContext, const char *AName, void *AAddress);
extern __adam_dllimport bool adam_context_build(int64_t AContext, const char *AName, const char *AText);
extern __adam_dllimport bool adam_context_swap(int64_t AContext);
extern __adam_dllimport void *adam_context_get_symbol(int64_t AContext, const char *AName);
__adam_noreturn extern __adam_dllimport void adam_entry_unbound(const char *AName);
extern __adam_dllimport const char *adam_context_reports(int64_t AContext);

#ifdef __cplusplus
}
#endif

#endif
