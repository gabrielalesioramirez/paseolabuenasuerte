-- La cancelación automática la corre solo pg_cron: nadie desde internet tiene que poder llamarla
revoke execute on function cancelar_transferencias_vencidas() from public, anon, authenticated;
