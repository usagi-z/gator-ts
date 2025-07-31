{
  description = "example-node-js-flake";

  inputs = {
    nixpkgs.url = "nixpkgs/nixos-25.05";
    flake-utils.url = "github:numtide/flake-utils";
    bootdev-cli.url = "github:bootdotdev/bootdev";
    bootdev-cli.flake = false;
  };

  outputs = inputs @ { self, nixpkgs, flake-utils, ... }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs {
          inherit system;
        };

        bootdev-cli = pkgs.buildGoModule {
          name = "bootdev-cli";
          src = inputs.bootdev-cli;
          vendorHash = "sha256-jhRoPXgfntDauInD+F7koCaJlX4XDj+jQSe/uEEYIMM=";
        };

      in {
        flakedPkgs = pkgs;

        devShell = pkgs.mkShell {
          buildInputs = with pkgs; [
            nodejs_22
            typescript
            typescript-language-server
            emmet-ls
            # nodePackages.ts-node
          ] ++ [ bootdev-cli ];
        };
      }
    );
}
