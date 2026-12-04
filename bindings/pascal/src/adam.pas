// adam.pas - the Pascal interface of the Adam dll adam, written by adam: do not edit

unit adam;

{$IFDEF FPC}{$MODE DELPHIUNICODE}{$ENDIF}

interface

const
  { adamLibrary }
{$IFDEF MSWINDOWS}
  adamLibrary = 'adam.dll';
{$ENDIF}
{$IFDEF LINUX}
  adamLibrary = 'libadam.so';
{$ENDIF}

function adam_init(): Boolean; cdecl; external adamLibrary;
procedure adam_shutdown(); cdecl; external adamLibrary;
function adam_context_new(): Int64; cdecl; external adamLibrary;
procedure adam_context_free(const AContext: Int64); cdecl; external adamLibrary;
procedure adam_context_add_module_path(const AContext: Int64; const APath: PAnsiChar); cdecl; external adamLibrary;
procedure adam_context_add_symbol(const AContext: Int64; const AName: PAnsiChar; const AAddress: Pointer); cdecl; external adamLibrary;
function adam_context_build(const AContext: Int64; const AName: PAnsiChar; const AText: PAnsiChar): Boolean; cdecl; external adamLibrary;
function adam_context_swap(const AContext: Int64): Boolean; cdecl; external adamLibrary;
function adam_context_get_symbol(const AContext: Int64; const AName: PAnsiChar): Pointer; cdecl; external adamLibrary;
procedure adam_entry_unbound(const AName: PAnsiChar); cdecl; external adamLibrary;
function adam_context_reports(const AContext: Int64): PAnsiChar; cdecl; external adamLibrary;

implementation

end.
