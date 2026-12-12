const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LostSlot Smart Contract", function () {
  const MIN_BET = ethers.parseEther("0.001");
  const MAX_BET = ethers.parseEther("0.1");
  const INITIAL_TREASURY = ethers.parseEther("10");
  const INITIAL_JACKPOT = ethers.parseEther("0.5");

  // Symbol IDs
  const RUNE = 0;
  const COIN = 1;
  const SAPPHIRE = 2;
  const CHALICE = 3;
  const COMPASS = 4;
  const SCARAB = 5;
  const WILD = 6;
  const SCATTER = 7;

  async function deployHarnessFixture() {
    const [owner, player, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("LostSlotHarness");
    const slot = await Factory.deploy(MIN_BET, MAX_BET, {
      value: INITIAL_TREASURY,
    });
    await slot.waitForDeployment();
    await slot.seedJackpot({ value: INITIAL_JACKPOT });
    return { slot, owner, player, other };
  }

  describe("Deployment & Configuration", function () {
    it("initializes limits, treasury, jackpot, paylines, and paytable", async function () {
      const { slot } = await deployHarnessFixture();
      const cfg = await slot.getGameConfig();

      expect(cfg._minBet).to.equal(MIN_BET);
      expect(cfg._maxBet).to.equal(MAX_BET);
      expect(cfg._jackpotPool).to.equal(INITIAL_JACKPOT);
      expect(cfg._houseLiquidity).to.equal(INITIAL_TREASURY);
      expect(cfg._totalSpins).to.equal(0n);
      expect(cfg._isPaused).to.equal(false);

      const paylines = await slot.getPaylines();
      expect(paylines.length).to.equal(9);
      expect(paylines[0].map(Number)).to.deep.equal([1, 1, 1, 1, 1]);

      const paytable = await slot.getPaytable();
      expect(paytable.length).to.equal(8);
      expect(paytable[WILD].map(Number)).to.deep.equal([450, 1400, 5000]);
    });

    it("rejects invalid bet limits in constructor", async function () {
      const Factory = await ethers.getContractFactory("LostSlot");
      await expect(Factory.deploy(0, MAX_BET)).to.be.revertedWithCustomError(
        Factory,
        "InvalidBetLimits"
      );
      await expect(
        Factory.deploy(MAX_BET, MIN_BET)
      ).to.be.revertedWithCustomError(Factory, "InvalidBetLimits");
    });
  });

  describe("Bet Validation & Random Spins", function () {
    it("reverts if bet is below minBet or above maxBet", async function () {
      const { slot, player } = await deployHarnessFixture();

      await expect(
        slot.connect(player).spin({ value: ethers.parseEther("0.0005") })
      ).to.be.revertedWithCustomError(slot, "InvalidBetAmount");

      await expect(
        slot.connect(player).spin({ value: ethers.parseEther("0.2") })
      ).to.be.revertedWithCustomError(slot, "InvalidBetAmount");
    });

    it("reverts when house liquidity is below 50x the wager", async function () {
      const [owner, player] = await ethers.getSigners();
      const Factory = await ethers.getContractFactory("LostSlot");
      // Fund only 0.2 ETH; 0.01 ETH bet needs 0.5 ETH liquidity
      const slot = await Factory.deploy(MIN_BET, MAX_BET, {
        value: ethers.parseEther("0.2"),
      });

      await expect(
        slot.connect(player).spin({ value: ethers.parseEther("0.01") })
      ).to.be.revertedWithCustomError(slot, "InsufficientHouseLiquidity");
    });

    it("executes a random paid spin, feeds 5% to jackpot, and emits SpinResult", async function () {
      const { slot, player } = await deployHarnessFixture();
      const bet = ethers.parseEther("0.02");

      const tx = await slot.connect(player).spin({ value: bet });
      const receipt = await tx.wait();

      const event = receipt.logs
        .map((log) => {
          try {
            return slot.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((parsed) => parsed && parsed.name === "SpinResult");

      expect(event).to.not.be.undefined;
      expect(event.args.spinId).to.equal(1n);
      expect(event.args.player).to.equal(player.address);
      expect(event.args.bet).to.equal(bet);
      expect(event.args.grid.length).to.equal(15);
      expect(event.args.isFreeSpin).to.equal(false);

      // 5% of 0.02 ETH = 0.001 ETH added to jackpot (unless jackpot hit)
      if (event.args.jackpotWon === 0n) {
        expect(await slot.jackpotPool()).to.equal(
          INITIAL_JACKPOT + ethers.parseEther("0.001")
        );
      }
    });
  });

  describe("Deterministic Paylines, Wilds, Scatters & Free Spins", function () {
    it("pays 0 on a losing grid with no matches and <3 scatters", async function () {
      const { slot, player } = await deployHarnessFixture();
      // Col 0 uses {0,1,2}, Col 1 uses {3,4,5} => zero possible payline matches
      const losingGrid = [
        RUNE, CHALICE, RUNE, CHALICE, RUNE,
        COIN, COMPASS, COIN, COMPASS, COIN,
        SAPPHIRE, SCARAB, SAPPHIRE, SCARAB, SAPPHIRE,
      ];
      await slot.setFixedGrid(losingGrid);

      const bet = ethers.parseEther("0.01");
      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          0n,
          0n,
          losingGrid,
          0,
          0,
          false
        );
    });

    it("pays 3x SCARAB (3.0x bet) on center line (Line 0)", async function () {
      const { slot, player } = await deployHarnessFixture();
      const grid = [
        RUNE, CHALICE, RUNE, CHALICE, RUNE,
        SCARAB, SCARAB, SCARAB, COMPASS, COIN,
        SAPPHIRE, COIN, SAPPHIRE, CHALICE, SAPPHIRE,
      ];
      await slot.setFixedGrid(grid);

      const bet = ethers.parseEther("0.01");
      const expectedPayout = (bet * 300n) / 100n; // 3.0x = 0.03 ETH

      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          expectedPayout,
          0n,
          grid,
          1, // bit 0 = line 0
          0,
          false
        );
    });

    it("evaluates diagonal paylines (Line 4 Pyramid Peak) accurately", async function () {
      const { slot, player } = await deployHarnessFixture();
      // Line 4: [2, 1, 0, 1, 2] => 4x COMPASS (5.5x)
      const grid = [
        RUNE, CHALICE, COMPASS, CHALICE, RUNE,
        COIN, COMPASS, RUNE, COMPASS, COIN,
        COMPASS, SCARAB, SAPPHIRE, SCARAB, SAPPHIRE,
      ];
      await slot.setFixedGrid(grid);

      const bet = ethers.parseEther("0.01");
      const expectedPayout = (bet * 550n) / 100n; // 5.5x

      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          expectedPayout,
          0n,
          grid,
          1 << 4, // bit 4 = line 4
          0,
          false
        );
    });

    it("substitutes WILD optimally: chooses higher of pure-Wild vs substituted-regular payout", async function () {
      const { slot, player } = await deployHarnessFixture();
      // Center line: [WILD, WILD, WILD, SCARAB, SCARAB]
      // Pure Wild = 3x WILD (450), Substituted Scarab = 5x SCARAB (2800) => picks 2800!
      const grid = [
        RUNE, CHALICE, RUNE, CHALICE, RUNE,
        WILD, WILD, WILD, SCARAB, SCARAB,
        SAPPHIRE, COMPASS, SAPPHIRE, COMPASS, SAPPHIRE,
      ];
      await slot.setFixedGrid(grid);

      const bet = ethers.parseEther("0.01");
      const expectedPayout = (bet * 2800n) / 100n;

      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          expectedPayout,
          0n,
          grid,
          1, // only line 0
          0,
          false
        );
    });

    it("awards Scatter instant win + Free Spins and applies 2x multiplier in spinFree()", async function () {
      const { slot, player } = await deployHarnessFixture();
      // 3 Scatters scattered across non-matching lines
      const scatterGrid = [
        SCATTER, CHALICE, RUNE, CHALICE, RUNE,
        COIN, COMPASS, SCATTER, COMPASS, COIN,
        SAPPHIRE, SCARAB, SAPPHIRE, SCARAB, SCATTER,
      ];
      await slot.setFixedGrid(scatterGrid);

      const bet = ethers.parseEther("0.02");
      const scatterPayout = (bet * 200n) / 100n; // 2.0x

      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          scatterPayout,
          0n,
          scatterGrid,
          0,
          5, // 3 scatters => 5 free spins
          false
        );

      const stateAfterScatter = await slot.getPlayerState(player.address);
      expect(stateAfterScatter.freeSpinsLeft).to.equal(5n);
      expect(stateAfterScatter.lockedFreeSpinBet).to.equal(bet);

      // Now execute a Free Spin landing 3x SCARAB on center line => 300 * 2x = 600 (6.0x bet)!
      const freeWinGrid = [
        RUNE, CHALICE, RUNE, CHALICE, RUNE,
        SCARAB, SCARAB, SCARAB, COMPASS, COIN,
        SAPPHIRE, COIN, SAPPHIRE, CHALICE, SAPPHIRE,
      ];
      await slot.setFixedGrid(freeWinGrid);

      const freeExpectedPayout = (bet * 600n) / 100n; // 2x multiplier applied!

      await expect(slot.connect(player).spinFree())
        .to.emit(slot, "SpinResult")
        .withArgs(
          2n,
          player.address,
          bet,
          freeExpectedPayout,
          0n,
          freeWinGrid,
          1,
          0,
          true
        );

      const stateAfterFree = await slot.getPlayerState(player.address);
      expect(stateAfterFree.freeSpinsLeft).to.equal(4n);
    });

    it("reverts spinFree() when player has no free spins", async function () {
      const { slot, player } = await deployHarnessFixture();
      await expect(
        slot.connect(player).spinFree()
      ).to.be.revertedWithCustomError(slot, "NoFreeSpinsAvailable");
    });

    it("triggers Progressive Jackpot on 5 WILDs on Center Line (Line 0)", async function () {
      const { slot, player } = await deployHarnessFixture();
      const jackpotGrid = [
        RUNE, CHALICE, RUNE, CHALICE, RUNE,
        WILD, WILD, WILD, WILD, WILD,
        SAPPHIRE, SCARAB, SAPPHIRE, SCARAB, SAPPHIRE,
      ];
      await slot.setFixedGrid(jackpotGrid);

      const bet = ethers.parseEther("0.02");
      const jackpotBefore = await slot.jackpotPool();
      const jackpotContribution = (bet * 500n) / 10000n;
      const expectedJackpot = jackpotBefore + jackpotContribution;
      const linePayout = (bet * 5000n) / 100n; // 50x WILD line win
      const expectedTotal = linePayout + expectedJackpot;

      await expect(slot.connect(player).spin({ value: bet }))
        .to.emit(slot, "SpinResult")
        .withArgs(
          1n,
          player.address,
          bet,
          expectedTotal,
          expectedJackpot,
          jackpotGrid,
          1, // line 0
          0,
          false
        );

      expect(await slot.jackpotPool()).to.equal(0n);
    });
  });

  describe("Security, Deferred Payouts & Owner Controls", function () {
    it("defers payouts safely when receiver rejects ETH and allows claiming later", async function () {
      const { slot } = await deployHarnessFixture();
      const Rejector = await ethers.getContractFactory("RejectingPlayer");
      const rejector = await Rejector.deploy();
      await rejector.waitForDeployment();

      const grid = [
        RUNE, COIN, SAPPHIRE, CHALICE, COMPASS,
        SCARAB, SCARAB, SCARAB, RUNE, COIN,
        SAPPHIRE, CHALICE, COMPASS, COIN, RUNE,
      ];
      await slot.setFixedGrid(grid);

      const bet = ethers.parseEther("0.01");
      const expectedPayout = (bet * 300n) / 100n;

      await expect(rejector.playSpin(slot, { value: bet }))
        .to.emit(slot, "PayoutDeferred")
        .withArgs(await rejector.getAddress(), expectedPayout);

      expect(await slot.pendingWithdrawals(await rejector.getAddress())).to.equal(
        expectedPayout
      );
      expect(await slot.totalPendingWithdrawals()).to.equal(expectedPayout);

      // Enable receiving and claim
      await rejector.setAcceptEth(true);
      await expect(rejector.claim(slot))
        .to.emit(slot, "PendingWinningsClaimed")
        .withArgs(await rejector.getAddress(), expectedPayout);

      expect(await slot.pendingWithdrawals(await rejector.getAddress())).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await rejector.getAddress())
      ).to.equal(expectedPayout);
    });

    it("prevents owner from withdrawing jackpotPool funds", async function () {
      const { slot, owner } = await deployHarnessFixture();
      const totalBal = await ethers.provider.getBalance(await slot.getAddress());

      // Attempting to withdraw full contract balance (which includes jackpotPool) must fail
      await expect(
        slot.connect(owner).withdrawHouseProfit(totalBal)
      ).to.be.revertedWithCustomError(slot, "ExceedsWithdrawableHouseFunds");

      // Withdrawing within houseLiquidity succeeds
      const withdrawAmt = ethers.parseEther("1");
      await expect(slot.connect(owner).withdrawHouseProfit(withdrawAmt))
        .to.emit(slot, "HouseProfitWithdrawn")
        .withArgs(owner.address, withdrawAmt);
    });

    it("enforces pause/unpause and owner-only restrictions", async function () {
      const { slot, owner, player } = await deployHarnessFixture();

      await expect(slot.connect(player).pause()).to.be.revertedWithCustomError(
        slot,
        "OwnableUnauthorizedAccount"
      );

      await slot.connect(owner).pause();
      await expect(
        slot.connect(player).spin({ value: MIN_BET })
      ).to.be.revertedWithCustomError(slot, "EnforcedPause");

      await slot.connect(owner).unpause();
      await expect(slot.connect(player).spin({ value: MIN_BET })).to.emit(
        slot,
        "SpinResult"
      );
    });
  });
});
