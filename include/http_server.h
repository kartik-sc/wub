#ifndef HTTP_SERVER_H
#define HTTP_SERVER_H

/**
 * Run the CrawlScope HTTP API server (blocking).
 * @param port TCP port to bind on 0.0.0.0
 * @return process exit code (0 on clean shutdown, non-zero on bind failure)
 */
int run_server(int port);

#endif // HTTP_SERVER_H
