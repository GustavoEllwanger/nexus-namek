# Avisos de capturas raras no Discord

Crie um canal como `#capturas-raras` e um cargo como **Capturas Raras**. Entregue o cargo aos jogadores que quiserem receber os avisos. Configure o cargo para aceitar menções e confirme que seus membros podem ver o canal.

Nas integrações do canal, crie um webhook e copie sua URL. No modo desenvolvedor do Discord, clique com o botão direito no cargo e copie o ID.

Após instalar o patch, abra o arquivo na EC2 com `sudoedit /opt/alca-rng/.env` e configure estas duas variáveis. Guarde a URL no servidor e use os valores abaixo apenas como modelo.

```dotenv
ALCA_DISCORD_RARE_WEBHOOK=https://discord.com/api/webhooks/ID/TOKEN
ALCA_DISCORD_RARE_ROLE_ID=ID_NUMERICO_DO_CARGO
```

Reinicie o serviço com `sudo systemctl restart alca-rng` e confira `curl -fsS http://127.0.0.1:4173/api/health`. Veja os registros com `sudo journalctl -u alca-rng -n 30 --no-pager`.

O cargo é marcado para capturas com raridade registrada superior a 1 em 3.000.000 e para as três raridades mais altas. Capturas ainda ocultas aparecem como `???` ou em um aviso separado com uma fala, conforme a raridade. A recuperação AFK agrupa os avisos comuns ao concluir e entrega cada aviso misterioso separadamente. O webhook usa uma fila SQLite e só autoriza a menção ao cargo configurado. Falhas de entrega são tratadas em segundo plano. Uma resposta perdida após o Discord aceitar a mensagem pode gerar repetição na nova tentativa.

O patch é opcional e pode rodar com as variáveis ausentes. Para desativar os avisos, retire as duas configurações do `.env` e reinicie o serviço.
